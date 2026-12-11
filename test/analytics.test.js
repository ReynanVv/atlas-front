import test from 'node:test'
import assert from 'node:assert/strict'
import { metric,signed,csvCell } from '../src/analytics/format.js'
test('missing metrics are not rendered as zero',()=>{assert.equal(metric(null,'%'),'—');assert.equal(signed(null),'—');assert.equal(metric(0,'%'),'0%')})
test('CSV neutralizes formulas and preserves numeric values',()=>{assert.equal(csvCell('=SUM(1,2)'),'"'+"'"+'=SUM(1,2)"');assert.equal(csvCell(-2),'"-2"')})
