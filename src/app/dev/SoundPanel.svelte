<script lang="ts">
  import { appSounds, playAppSound, type AppSound } from '../app-sounds'
  import {
    gameSounds,
    playGameSound,
    playScoreNote,
    resetScoreNotes,
    scoreSound,
    type GameSound,
    type SoundSpec,
  } from '../../features/game/audio/game-sounds'
  import { unlockAudio } from '../../platform/audio/audio'

  /**
   * Development only: tunes every sound's volume and delay live, by editing
   * the sound tables in memory. Nothing is saved; "Copier" gives the
   * values to carry over into `game-sounds.ts` and `app-sounds.ts`.
   */

  /** One row per tuning: moments that share a spec are tuned together. */
  type Row = { names: string[]; spec: Omit<SoundSpec, 'file'>; play: () => void }

  const rows: Row[] = []
  function addRow(name: string, spec: Row['spec'], play: () => void) {
    const row = rows.find((other) => other.spec === spec)
    if (row) row.names.push(name)
    else rows.push({ names: [name], spec, play })
  }

  for (const [name, spec] of Object.entries(gameSounds))
    addRow(name, spec, () => playGameSound(name as GameSound))
  addRow('score-note', scoreSound, () => {
    resetScoreNotes()
    playScoreNote()
  })
  for (const [name, spec] of Object.entries(appSounds))
    addRow(name, spec, () => playAppSound(name as AppSound))

  let isOpen = $state(false)
  let copyLabel = $state('Copier')

  function setNumber(row: Row, key: 'volume' | 'delay', text: string) {
    const value = Number(text.replace(',', '.'))
    if (text.trim() === '' || !Number.isFinite(value)) return
    row.spec[key] = key === 'volume' ? Math.min(1, Math.max(0, value)) : value
  }

  function play(row: Row) {
    unlockAudio()
    row.play()
  }

  function tuningText() {
    return rows
      .map(({ names, spec }) => `${names.join(' / ')}: volume ${spec.volume}, delay ${spec.delay}`)
      .join('\n')
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(tuningText())
      copyLabel = 'Copié'
    } catch {
      copyLabel = 'Échec'
    }
    setTimeout(() => (copyLabel = 'Copier'), 1500)
  }
</script>

<!-- Keys typed here must not reach the game's shortcuts. -->
<div class="sound-panel" role="presentation" onkeydown={(event) => event.stopPropagation()}>
  {#if isOpen}
    <section class="sound-panel__sheet" aria-label="Réglage des sons">
      <table>
        <thead>
          <tr><th></th><th>Son</th><th>Volume</th><th>Délai (ms)</th></tr>
        </thead>
        <tbody>
          {#each rows as row (row.names.join())}
            <tr>
              <td>
                <button
                  type="button"
                  aria-label={`Jouer ${row.names[0]}`}
                  onclick={() => play(row)}
                >
                  ▶︎
                </button>
              </td>
              <td class="sound-panel__name">{row.names.join(' / ')}</td>
              <td>
                <input
                  type="text"
                  inputmode="decimal"
                  value={row.spec.volume}
                  aria-label={`Volume ${row.names[0]}`}
                  onchange={(event) => setNumber(row, 'volume', event.currentTarget.value)}
                />
              </td>
              <td>
                <input
                  type="text"
                  inputmode="numeric"
                  value={row.spec.delay}
                  aria-label={`Délai ${row.names[0]}`}
                  onchange={(event) => setNumber(row, 'delay', event.currentTarget.value)}
                />
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
      <button type="button" class="sound-panel__copy" onclick={copy}>{copyLabel}</button>
    </section>
  {/if}
  <button
    type="button"
    class="sound-panel__toggle"
    aria-expanded={isOpen}
    aria-label="Réglage des sons"
    onclick={() => (isOpen = !isOpen)}
  >
    ♪
  </button>
</div>

<style>
  .sound-panel {
    position: fixed;
    bottom: 8px;
    left: 8px;
    z-index: 10;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    font:
      12px/1.3 ui-monospace,
      monospace;
  }

  .sound-panel button {
    padding: 2px 6px;
    border: 1px solid #888;
    border-radius: 4px;
    background: #fff;
    color: #222;
    font: inherit;
    cursor: pointer;
  }

  .sound-panel__toggle.sound-panel__toggle {
    width: 24px;
    height: 24px;
    padding: 0;
    border-radius: 50%;
    opacity: 0.25;
  }

  .sound-panel__toggle:hover,
  .sound-panel__toggle[aria-expanded='true'] {
    opacity: 1;
  }

  .sound-panel__sheet {
    max-height: calc(100vh - 56px);
    overflow: auto;
    padding: 8px;
    border-radius: 6px;
    background: rgb(255 255 255 / 0.95);
    box-shadow: 0 2px 12px rgb(0 0 0 / 0.3);
    color: #222;
  }

  table {
    border-collapse: collapse;
  }

  th {
    text-align: left;
    font-weight: 600;
  }

  th,
  td {
    padding: 2px 4px;
  }

  .sound-panel__name {
    white-space: nowrap;
  }

  input {
    width: 48px;
    padding: 1px 4px;
    border: 1px solid #aaa;
    border-radius: 3px;
    font: inherit;
  }

  .sound-panel__copy {
    margin-top: 6px;
  }
</style>
