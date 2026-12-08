import { Guard } from 'openloops/guardrails'
import { isValidCnpj, isValidCpf, isValidCuit, isValidCurp, isValidNit, isValidRut } from './validators'

export type LatamIdKind = 'cpf' | 'cnpj' | 'rut' | 'cuit' | 'curp' | 'nit'

interface IdSpec {
    label: string
    /** Finds candidates in free text. Formatting is optional unless the ID is ambiguous without it. */
    pattern: RegExp
    isValid: (candidate: string) => boolean
}

const SPECS: Record<LatamIdKind, IdSpec> = {
    cpf: { label: 'Brazilian CPF', pattern: /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, isValid: isValidCpf },
    cnpj: { label: 'Brazilian CNPJ', pattern: /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, isValid: isValidCnpj },
    // The dash before the check digit is required: without it, any 8 or 9 digit number could match.
    rut: { label: 'Chilean RUT', pattern: /\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b/g, isValid: isValidRut },
    cuit: { label: 'Argentine CUIT/CUIL', pattern: /\b\d{2}-?\d{8}-?\d\b/g, isValid: isValidCuit },
    curp: { label: 'Mexican CURP', pattern: /\b[A-Za-z]{4}\d{6}[A-Za-z]{6}[A-Za-z\d]\d\b/g, isValid: isValidCurp },
    // Same reason as the RUT: the dash separates the check digit from a plain number.
    nit: { label: 'Colombian NIT', pattern: /\b\d{1,3}(?:\.?\d{3}){1,4}-\d\b/g, isValid: isValidNit },
}

export const ALL_KINDS = Object.keys(SPECS) as LatamIdKind[]

/** Returns the kinds of ID found in a message, each only once, in the order of `kinds`. */
export function findLatamIds (message: string, kinds: readonly LatamIdKind[] = ALL_KINDS): LatamIdKind[] {
    return kinds.filter(kind => {
        const { pattern, isValid } = SPECS[kind]
        return (message.match(pattern) ?? []).some(isValid)
    })
}

const DEFAULT_REPLY = 'Please do not share identity or tax ID numbers in this conversation.'

export interface LatamIdGuardOptions {
    /** Which IDs to block. Defaults to all of them. */
    kinds?: readonly LatamIdKind[]
    /** Guard name, shown in the traces. Defaults to `block_latam_ids`. */
    name?: string
    /** Text the user receives when a message is blocked. */
    reply?: string
}

/**
 * Builds an input guard that blocks messages with any of the given IDs.
 * The reason written to the traces names the kind of ID, never the number itself.
 */
export function createLatamIdGuard (options: LatamIdGuardOptions = {}): Guard<'input'> {
    const kinds = options.kinds ?? ALL_KINDS
    if (kinds.length === 0) throw new Error('createLatamIdGuard needs at least one kind')

    return new Guard({
        name: options.name ?? 'block_latam_ids',
        description: `Blocks messages that contain a ${kinds.map(kind => SPECS[kind].label).join(', ')}`,
        type: 'input',
        reply: options.reply ?? DEFAULT_REPLY,
        handler: ({ message }) => {
            const found = findLatamIds(message, kinds)
            return found.length > 0
                ? { passed: false, reason: found.map(kind => SPECS[kind].label).join(', ') }
                : { passed: true }
        },
    })
}

/** Blocks every supported ID: CPF, CNPJ, RUT, CUIT/CUIL, CURP and NIT. */
export const blockLatamIds = createLatamIdGuard()

export const blockCpf = createLatamIdGuard({ kinds: ['cpf'], name: 'block_cpf' })
export const blockCnpj = createLatamIdGuard({ kinds: ['cnpj'], name: 'block_cnpj' })
export const blockRut = createLatamIdGuard({ kinds: ['rut'], name: 'block_rut' })
export const blockCuit = createLatamIdGuard({ kinds: ['cuit'], name: 'block_cuit' })
export const blockCurp = createLatamIdGuard({ kinds: ['curp'], name: 'block_curp' })
export const blockNit = createLatamIdGuard({ kinds: ['nit'], name: 'block_nit' })
