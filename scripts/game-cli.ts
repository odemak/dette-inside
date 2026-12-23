import { randomInt } from 'node:crypto'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { defaultRuleset } from '../src/features/rulesets/rulesets.ts'
import {
  applyGameCommand,
  cmd,
  createGame,
  type BurningDebt,
  type Debt,
  type Game,
  type GameCommand,
  type GameEvent,
} from '../src/features/game/engine/index.ts'

const destinationNames = ['fire', 'fridge', 'ceiling', 'cellar'] as const
type DestinationName = (typeof destinationNames)[number]

if (process.argv.includes('--help')) {
  printUsage()
} else {
  await runCli(readSeed(process.argv[2]))
}

async function runCli(seed: number): Promise<void> {
  const readline = createInterface({ input: stdin, output: stdout })
  const commands: GameCommand[] = []
  let game = createGame(defaultRuleset, seed, 'classic')
  let events: GameEvent[] = []
  let message = 'Choose a command.'
  let isRunning = true

  render(game, seed, events, message)
  stdout.write('\n> ')

  for await (const rawInput of readline) {
    const input = rawInput.trim()
    const parsed = parseInput(input)

    if (parsed.kind === 'quit') {
      isRunning = false
    } else if (parsed.kind === 'message') {
      events = []
      message = parsed.message
    } else {
      const result = applyGameCommand(game, defaultRuleset, parsed.command)

      if (!result.accepted) {
        events = []
        message = `Command rejected: ${result.error.code}`
      } else {
        game = result.game
        commands.push(parsed.command)
        events = result.events
        message = 'Command accepted.'
      }
    }

    if (!isRunning || game.status === 'finished') break

    render(game, seed, events, message)
    stdout.write('\n> ')
  }

  readline.close()
  render(game, seed, events, game.status === 'finished' ? 'Game over.' : 'Session ended.')
  console.log('\nReplay data:')
  console.log(JSON.stringify({ rulesetVersion: defaultRuleset.version, seed, commands }))
}

function readSeed(argument: string | undefined): number {
  if (argument === undefined) return randomInt(0, 4_294_967_296)

  const seed = Number(argument)

  if (Number.isInteger(seed) && seed >= 0 && seed <= 4_294_967_295) return seed

  throw new Error(`Seed must be an unsigned 32-bit integer, received: ${argument}`)
}

function parseInput(
  input: string,
):
  | { kind: 'command'; command: GameCommand }
  | { kind: 'message'; message: string }
  | { kind: 'quit' } {
  const [rawName, ...arguments_] = input.split(/\s+/)
  const name = rawName.toLowerCase()

  if (name === 'quit' || name === 'q') return { kind: 'quit' }
  if (name === 'help' || name === 'h') return { kind: 'message', message: usageText() }
  if (name === 'end') return { kind: 'command', command: [cmd.endTurn] }

  if (name === 'fridge' && arguments_.length === 1) {
    if (arguments_[0].toLowerCase() === 'open') {
      return { kind: 'command', command: [cmd.setFridgeDoor, true] }
    }

    if (arguments_[0].toLowerCase() === 'close') {
      return { kind: 'command', command: [cmd.setFridgeDoor, false] }
    }
  }

  if (name === 'move' && arguments_.length === 2) {
    const [debtId, destination] = arguments_
    const normalizedDestination = destination.toLowerCase()

    if (isDestination(normalizedDestination)) {
      return { kind: 'command', command: [cmd.moveDebt, debtId, normalizedDestination] }
    }
  }

  return { kind: 'message', message: 'Unknown command. Type help for usage.' }
}

function isDestination(value: string): value is DestinationName {
  return destinationNames.includes(value as DestinationName)
}

function render(game: Game, seed: number, events: GameEvent[], message: string): void {
  console.clear()
  console.log('DETTE INSIDE — engine CLI')
  console.log(`Seed ${seed} · Ruleset ${defaultRuleset.version}`)
  console.log(`Turn ${game.turn} · Score ${game.score} Md · ${game.status.toUpperCase()}`)
  console.log()
  console.log(`Desk    ${formatDebts(game.zones.desk.debts)}`)
  console.log(
    `Fridge  ${game.zones.fridge.isOpen ? 'open' : 'closed'} · freeze ${game.zones.fridge.freezeProgress}/${defaultRuleset.zones.fridge.freezeTurns} ${formatDebts(game.zones.fridge.debts)}`,
  )
  console.log(`Ceiling ${formatDebts(game.zones.ceiling.debts)}`)
  console.log(
    `Fire    ${formatFireDebts(game.zones.fire.debts, defaultRuleset.zones.fire.turnsPerValue)}`,
  )
  console.log(`Cellar  ${formatDebts(game.zones.cellar.debts)}`)
  console.log()
  console.log(message)

  if (events.length > 0) {
    console.log('\nEvents:')
    events.forEach((event, index) => console.log(` ${index + 1}. ${formatEvent(event)}`))
  }

  console.log(
    '\nmove <debt-id> <fire|fridge|ceiling|cellar> · fridge <open|close> · end · help · quit',
  )
}

function formatDebts(debts: Debt[]): string {
  return debts.length === 0 ? '—' : debts.map(formatDebt).join('  ')
}

function formatFireDebts(debts: BurningDebt[], turnsPerValue: number): string {
  return debts.length === 0
    ? '—'
    : debts
        .map(
          ({ debt, burnProgress }) =>
            `${formatDebt(debt)} (${burnProgress}/${debt.value * turnsPerValue})`,
        )
        .join('  ')
}

function formatDebt(debt: Debt): string {
  return `${debt.id}:${debt.value}Md${debt.trait === undefined ? '' : `[${debt.trait}]`}`
}

function formatEvent(event: GameEvent): string {
  switch (event.type) {
    case 'debt-moved':
      return `${event.debtId} moved from ${event.source} to ${event.destination}`
    case 'fridge-door-set':
      return `fridge door ${event.isOpen ? 'opened' : 'closed'}`
    case 'ceiling-series-cleared':
      return `ceiling series cleared: ${formatDebts(event.debts)}`
    case 'score-increased':
      return `score +${event.amount} Md`
    case 'fridge-freeze-progressed':
      return `fridge freeze progress: ${event.progress}`
    case 'fridge-frozen':
      return `fridge frozen: ${formatDebts(event.debts)}`
    case 'fire-burn-progressed':
      return `fire advanced: ${event.debts.length} debt(s)`
    case 'fire-burned':
      return `fire burned: ${formatDebts(event.debts)}`
    case 'cellar-debts-increased':
      return `cellar increased: ${formatDebts(event.debts)}`
    case 'debts-dealt':
      return `dealt: ${formatDebts(event.debts)}`
    case 'game-ended':
      return `game ended (${event.reason})`
  }
}

function printUsage(): void {
  console.log(usageText())
}

function usageText(): string {
  return [
    'Usage: npm run game:cli -- [seed]',
    '',
    'Use a fixed unsigned 32-bit seed to reproduce a game.',
    'The CLI prints replay data when the session ends.',
  ].join('\n')
}
