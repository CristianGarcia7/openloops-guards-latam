import { describe, expect, it } from 'vitest'
import { isValidCnpj, isValidCpf, isValidCuit, isValidCurp, isValidNit, isValidRut } from '../src'

// Valid vectors were checked by hand against each published algorithm, not generated with this code.
const cases = [
    { name: 'CPF', isValid: isValidCpf, valid: ['529.982.247-25', '52998224725'], invalid: ['529.982.247-24', '111.111.111-11', '5299822472'] },
    { name: 'CNPJ', isValid: isValidCnpj, valid: ['11.222.333/0001-81', '11222333000181'], invalid: ['11.222.333/0001-80', '00.000.000/0000-00'] },
    { name: 'RUT', isValid: isValidRut, valid: ['12.345.678-5', '12345678-5', '10.000.013-K', '10000013-k'], invalid: ['12.345.678-4', '10.000.013-0', '123-4'] },
    { name: 'CUIT', isValid: isValidCuit, valid: ['20-12345678-6', '20123456786'], invalid: ['20-12345678-5', '99-12345678-6'] },
    { name: 'CURP', isValid: isValidCurp, valid: ['BADD110313HCMLNS06', 'badd110313hcmlns06'], invalid: ['BADD110313HCMLNS09', 'BADD111313HCMLNS06', 'BADD110313HXXLNS06'] },
    { name: 'NIT', isValid: isValidNit, valid: ['800.197.268-4', '800197268-4', '8001972684'], invalid: ['800.197.268-5', '12-3'] },
]

describe.each(cases)('$name', ({ isValid, valid, invalid }) => {
    it.each(valid)('accepts %s', value => expect(isValid(value)).toBe(true))
    it.each(invalid)('rejects %s', value => expect(isValid(value)).toBe(false))
})
