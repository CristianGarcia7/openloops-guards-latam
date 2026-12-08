import { describe, expect, it } from 'vitest'
import { Guard, type InputGuardContext } from 'openloops/guardrails'
import { blockCpf, blockLatamIds, blockNit, createLatamIdGuard, findLatamIds } from '../src'

// The guards only read `message`; the rest of the context is supplied by the harness at runtime.
const run = (guard: Guard<'input'>, message: string) => guard.run({ message } as InputGuardContext)

describe('blockLatamIds', () => {
    it.each([
        ['my CPF is 529.982.247-25', 'Brazilian CPF'],
        ['CNPJ 11222333000181 for the invoice', 'Brazilian CNPJ'],
        ['RUT: 10.000.013-K', 'Chilean RUT'],
        ['mi CUIT es 20-12345678-6', 'Argentine CUIT/CUIL'],
        ['CURP badd110313hcmlns06', 'Mexican CURP'],
        ['facturar al NIT 800.197.268-4 por favor', 'Colombian NIT'],
    ])('blocks "%s"', async (message, label) => {
        expect(await run(blockLatamIds, message)).toEqual({ passed: false, reason: label })
    })

    it.each([
        'order 529.982.247-24 is late',
        'call me at +55 11 98765-4321',
        'the invoice total was 1.250.000',
        'ticket 800.197.268-5 is closed',
        'meeting on 2026-12-08 at 10:00',
        'hello, can you help me with my account?',
    ])('lets "%s" pass', async message => {
        expect(await run(blockLatamIds, message)).toEqual({ passed: true })
    })

    it('names every kind found and never the number itself', async () => {
        const result = await run(blockLatamIds, 'CPF 529.982.247-25 and NIT 800197268-4')
        expect(result).toEqual({ passed: false, reason: 'Brazilian CPF, Colombian NIT' })
    })

    it('is an openloops Guard with a stable ref', () => {
        expect(blockLatamIds).toBeInstanceOf(Guard)
        expect(blockLatamIds.type).toBe('input')
        expect(blockLatamIds.ref).toBe(Guard.refFor('input', 'block_latam_ids'))
    })

    it('keeps its name and ref when the reply is changed', () => {
        const spanish = blockLatamIds.withReply('No compartas documentos de identidad en el chat.')
        expect(spanish.reply).toBe('No compartas documentos de identidad en el chat.')
        expect(spanish.ref).toBe(blockLatamIds.ref)
    })
})

describe('single kind guards', () => {
    it('only block their own kind', async () => {
        expect(await run(blockCpf, 'NIT 800.197.268-4')).toEqual({ passed: true })
        expect(await run(blockNit, 'NIT 800.197.268-4')).toEqual({ passed: false, reason: 'Colombian NIT' })
    })
})

describe('createLatamIdGuard', () => {
    it('uses the given kinds, name and reply', async () => {
        const guard = createLatamIdGuard({ kinds: ['rut', 'cuit'], name: 'southern_cone_ids', reply: 'No IDs, please.' })
        expect(guard.name).toBe('southern_cone_ids')
        expect(guard.reply).toBe('No IDs, please.')
        expect(await run(guard, 'CPF 529.982.247-25')).toEqual({ passed: true })
        expect(await run(guard, 'RUT 12.345.678-5')).toEqual({ passed: false, reason: 'Chilean RUT' })
    })

    it('refuses an empty list of kinds', () => {
        expect(() => createLatamIdGuard({ kinds: [] })).toThrow('at least one kind')
    })
})

describe('findLatamIds', () => {
    it('returns each kind once', () => {
        expect(findLatamIds('529.982.247-25 or 52998224725')).toEqual(['cpf'])
    })
})
