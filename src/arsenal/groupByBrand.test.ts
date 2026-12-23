import { expect, it } from 'vitest'
import { groupByBrand } from './groupByBrand'

const item = (name: string, brand?: string) => ({ name, spec: brand === undefined ? undefined : { brand } })

it('one group per brand, the brand with the most balls first, order kept inside', () => {
  const groups = groupByBrand([item('Alert', 'Brunswick'), item('Ion Max', 'Storm'), item('Bionic', 'Storm')])
  expect(groups.map((g) => [g.brand, g.items.map((i) => i.name)])).toEqual([['Storm', ['Ion Max', 'Bionic']], ['Brunswick', ['Alert']]])
})
it('the same brand typed differently is one group, under the first spelling', () => {
  expect(groupByBrand([item('A', 'Storm'), item('B', 'storm '), item('C', 'STORM')]).map((g) => [g.brand, g.items.length])).toEqual([['Storm', 3]])
})
it('equal counts go by name, and a ball with no brand goes last', () => {
  expect(groupByBrand([item('X'), item('Y', ' '), item('A', 'Storm'), item('B', 'Hammer')]).map((g) => g.brand)).toEqual(['Hammer', 'Storm', 'Other'])
})
