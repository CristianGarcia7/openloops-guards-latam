/**
 * Check digit validators for Latin American national ID and tax numbers.
 * Each one takes a candidate (formatted or not) and returns true only when its check digits match,
 * so random numbers of the same length are rarely mistaken for an ID.
 */

const onlyDigits = (value: string): string => value.replace(/\D/g, '')
const allSame = (value: string): boolean => /^(.)\1*$/.test(value)

function weightedSum (digits: string, weights: number[]): number {
    return weights.reduce((sum, weight, index) => sum + Number(digits[index]) * weight, 0)
}

/** Brazil, CPF (individual taxpayer): 11 digits, two mod 11 check digits. */
export function isValidCpf (value: string): boolean {
    const digits = onlyDigits(value)
    if (digits.length !== 11 || allSame(digits)) return false

    const check = (length: number): number => {
        const rest = weightedSum(digits, Array.from({ length }, (_, index) => length + 1 - index)) % 11
        return rest < 2 ? 0 : 11 - rest
    }

    return check(9) === Number(digits[9]) && check(10) === Number(digits[10])
}

/** Brazil, CNPJ (company): 14 digits, two mod 11 check digits. */
export function isValidCnpj (value: string): boolean {
    const digits = onlyDigits(value)
    if (digits.length !== 14 || allSame(digits)) return false

    const weights = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const check = (length: number): number => {
        const rest = weightedSum(digits, weights.slice(13 - length)) % 11
        return rest < 2 ? 0 : 11 - rest
    }

    return check(12) === Number(digits[12]) && check(13) === Number(digits[13])
}

/** Chile, RUT / RUN: 7 or 8 digits plus a mod 11 check digit (0-9 or K). */
export function isValidRut (value: string): boolean {
    const clean = value.replace(/[.\s-]/g, '').toUpperCase()
    const match = /^(\d{7,8})([\dK])$/.exec(clean)
    if (!match) return false

    const [, body, dv] = match
    let sum = 0
    let factor = 2
    for (let index = body.length - 1; index >= 0; index--) {
        sum += Number(body[index]) * factor
        factor = factor === 7 ? 2 : factor + 1
    }

    const expected = 11 - (sum % 11)
    return dv === (expected === 11 ? '0' : expected === 10 ? 'K' : String(expected))
}

const CUIT_PREFIXES = new Set(['20', '23', '24', '25', '26', '27', '30', '33', '34'])

/** Argentina, CUIT / CUIL: 11 digits with a known type prefix and a mod 11 check digit. */
export function isValidCuit (value: string): boolean {
    const digits = onlyDigits(value)
    if (digits.length !== 11 || !CUIT_PREFIXES.has(digits.slice(0, 2))) return false

    const rest = 11 - (weightedSum(digits, [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]) % 11)
    // 10 is never issued: AFIP changes the prefix to 23 or 33 instead.
    if (rest === 10) return false
    return (rest === 11 ? 0 : rest) === Number(digits[10])
}

const CURP_PATTERN = /^[A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HMX](?:AS|B[CS]|C[CLMSH]|D[FG]|G[TR]|HG|JC|M[CNS]|N[ETL]|OC|PL|Q[TR]|S[PLR]|T[CSL]|VZ|YN|ZS)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d$/
const CURP_ALPHABET = '0123456789ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'

/** Mexico, CURP: 18 characters with a fixed structure and a mod 10 check digit. */
export function isValidCurp (value: string): boolean {
    const curp = value.toUpperCase()
    if (!CURP_PATTERN.test(curp)) return false

    let sum = 0
    for (let index = 0; index < 17; index++) sum += CURP_ALPHABET.indexOf(curp[index]) * (18 - index)
    return (10 - (sum % 10)) % 10 === Number(curp[17])
}

const NIT_WEIGHTS = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71]

/** Colombia, NIT (tax ID): up to 15 digits plus the DIAN check digit, as in 800.197.268-4. */
export function isValidNit (value: string): boolean {
    const match = /^([\d.]+)-?(\d)$/.exec(value.replace(/\s/g, ''))
    if (!match) return false

    const body = onlyDigits(match[1])
    if (body.length < 6 || body.length > 15) return false

    let sum = 0
    for (let index = 0; index < body.length; index++) sum += Number(body[body.length - 1 - index]) * NIT_WEIGHTS[index]
    const rest = sum % 11
    return (rest > 1 ? 11 - rest : rest) === Number(match[2])
}
