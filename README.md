# openloops-guards-latam

[![CI](https://github.com/CristianGarcia7/openloops-guards-latam/actions/workflows/ci.yml/badge.svg)](https://github.com/CristianGarcia7/openloops-guards-latam/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/openloops-guards-latam)](https://www.npmjs.com/package/openloops-guards-latam)

Input guards for [Openloops](https://github.com/jbarcosdev/openloops) agents that stop users from sending
Latin American national ID and tax numbers to the model.

`openloops` ships `inputGuards.blockCard`, which only blocks card numbers that pass the Luhn check.
This package follows the same idea for the IDs a SaaS in Latin America actually receives: a message is
blocked only when a number **passes its official check digit**, so order numbers, phone numbers and
amounts keep flowing.

| Guard | Country | Document | Example |
| --- | --- | --- | --- |
| `blockCpf` | Brazil | CPF | `529.982.247-25` |
| `blockCnpj` | Brazil | CNPJ | `11.222.333/0001-81` |
| `blockRut` | Chile | RUT / RUN | `12.345.678-5` |
| `blockCuit` | Argentina | CUIT / CUIL | `20-12345678-6` |
| `blockCurp` | Mexico | CURP | `BADD110313HCMLNS06` |
| `blockNit` | Colombia | NIT | `800.197.268-4` |
| `blockLatamIds` | All of the above | | |

## Install

```bash
npm install openloops-guards-latam
```

`openloops` (0.27 or later) is a peer dependency, so the package uses the `Guard` class of your own install.

## Usage

```typescript
import { Agent } from 'openloops/core'
import { AgiLoop } from 'openloops/loops'
import { blockLatamIds } from 'openloops-guards-latam'

const agent = new Agent({ loop: new AgiLoop() })
agent.addGuard(blockLatamIds)
```

When a message is blocked, the model is never called and the user gets the guard's reply followed by
`Ref: <ref>`. The trace records which kind of ID was found (for example `Colombian NIT`), never the number.

Change the reply, as with any Openloops guard:

```typescript
agent.addGuard(blockLatamIds.withReply('Por favor no compartas documentos de identidad en el chat.'))
```

Block only some countries, with your own name and reply:

```typescript
import { createLatamIdGuard } from 'openloops-guards-latam'

agent.addGuard(createLatamIdGuard({
    kinds: ['cpf', 'cnpj'],
    name: 'block_brazilian_ids',
    reply: 'Por favor, não compartilhe CPF ou CNPJ nesta conversa.',
}))
```

The validators are exported too, for use outside the agent (forms, imports, tools):

```typescript
import { isValidNit, findLatamIds } from 'openloops-guards-latam'

isValidNit('800.197.268-4') // true
findLatamIds('CPF 529.982.247-25') // ['cpf']
```

## How detection works

1. A pattern per document finds candidates in the message, with or without dots and dashes.
2. Each candidate is checked with its official algorithm (mod 11 for CPF, CNPJ, RUT, CUIT and NIT, mod 10 for CURP).
   CURP also has its structure checked: birth date, sex and state code.
3. The message is blocked if any candidate is valid.

The dash before the check digit is required for the RUT and the NIT, because without it any plain number
of that length could match.

## Limits

- A check digit is not proof of identity. Roughly 1 in 11 to 1 in 100 random numbers of the right length
  pass, so an 11 digit number that is not a CPF can still be blocked now and then.
- Colombian cédulas and Peruvian DNIs have no check digit, so they cannot be told apart from other numbers
  and are not covered.
- The new alphanumeric CNPJ (Brazil, from July 2026) is not supported yet.

## Development

```bash
npm install
npm test
npm run build
```

Releases are published to npm from GitHub Actions with [provenance](https://docs.npmjs.com/generating-provenance-statements)
when a GitHub release is published (`.github/workflows/publish.yml`).

## License

MIT
