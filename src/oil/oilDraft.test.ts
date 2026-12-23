import { describe, expect, it } from 'vitest'
import { emptyRow, mirrorBoard, nextRow, oilToDraft, validateOilDraft } from './oilDraft'
import { roundThree, roundTwo } from './fixtures'

const row = (start: string, stop: string, loads: string, from: string, to: string) => ({ start, stop, loads, from, to })

describe('validateOilDraft', () => {
  it('a saved sheet survives the trip through the form', () => {
    expect(validateOilDraft(oilToDraft(roundThree))).toEqual({ ok: true, value: roundThree })
  })

  it('oil can go down at the foul line before the machine moves', () => {
    expect(validateOilDraft(oilToDraft(roundTwo))).toEqual({ ok: true, value: roundTwo })
  })

  it('but a buffing row, or one further down, has to cover some distance', () => {
    const only = (r: ReturnType<typeof row>) => validateOilDraft({ perBoard: '35', forward: [r], reverse: [] }).ok
    expect([only(row('2L', '2R', '0', '0', '0')), only(row('2L', '2R', '1', '5', '5'))]).toEqual([false, false])
  })

  it('skips rows left completely blank', () => {
    const result = validateOilDraft({ perBoard: '50', forward: [row('2L', '2R', '3', '0', '40'), emptyRow()], reverse: [emptyRow()] })
    expect(result).toEqual({ ok: true, value: { perBoard: 50, forward: [{ left: 2, right: 38, loads: 3, from: 0, to: 40 }], reverse: [] } })
  })

  it('needs at least one load', () => {
    expect(validateOilDraft({ perBoard: '50', forward: [emptyRow()], reverse: [] })).toEqual({
      ok: false, errors: { forward: ['Add at least one forward load.'], reverse: [] },
    })
  })

  it('says what is wrong, on the row it is wrong in', () => {
    const result = validateOilDraft({
      perBoard: '0',
      forward: [row('2L', '2R', '3', '0', '4'), row('2', '2R', '3', '4', '9'), row('2R', '2L', '3', '4', '9')],
      reverse: [row('2L', '2R', 'x', '9', '4'), row('2L', '2R', '1', '4', '4'), row('2L', '2R', '1', '70', '4')],
    })
    expect(result).toEqual({
      ok: false,
      errors: {
        perBoard: 'Oil per board is in microliters, above 0.',
        forward: [undefined, 'Boards look like 2L and 2R.', 'Start is the left board, stop is the right one.'],
        reverse: ['Loads is a whole number, 0 for buffing only.', 'Start and end distance are the same.', 'Distances are 0 to 60 ft.'],
      },
    })
  })
})

describe('typed distances', () => {
  const save = (from: string, to: string) => validateOilDraft({ perBoard: '50', forward: [row('2L', '2R', '3', from, to)], reverse: [] })

  it('takes a comma for the decimal point: they sit side by side on a keyboard', () => {
    expect(save('9,1', '19,2')).toMatchObject({ ok: true, value: { forward: [{ from: 9.1, to: 19.2 }] } })
  })

  it('tells a distance that is not a number from one that is off the lane', () => {
    expect(save('9..1', '4')).toMatchObject({ errors: { forward: ['From and To are numbers of feet, like 9.1.'] } })
    expect(save('0', '')).toMatchObject({ errors: { forward: ['From and To are numbers of feet, like 9.1.'] } })
    expect(save('0', '70')).toMatchObject({ errors: { forward: ['Distances are 0 to 60 ft.'] } })
  })
})

describe('filling in rows', () => {
  it('guesses the matching board on the other side', () => {
    expect(['2L', '11R', '20', 'x'].map(mirrorBoard)).toEqual(['2R', '11L', '20', ''])
  })

  it('a new row starts where the last one ended', () => {
    expect(nextRow([row('2L', '2R', '3', '0', '3.9')], '0')).toEqual(row('', '', '', '3.9', ''))
    expect(nextRow([], '0')).toEqual(row('', '', '', '0', ''))
  })
})
