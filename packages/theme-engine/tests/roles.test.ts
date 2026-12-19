import { describe, expect, it } from 'vitest'
import {
  authorize,
  COMMANDS,
  isRole,
  LIFECYCLE,
  NEXT,
  rolesFor,
  ROLES,
  SEPARATED_DUTIES,
} from '../src/index'
import matrix from '../src/roles.json'

describe('the role matrix', () => {
  it('names the six roles', () => {
    expect([...ROLES].sort()).toEqual([
      'approver',
      'auditor',
      'mapper',
      'publisher',
      'rollbacker',
      'submitter',
    ])
  })

  it('uses only known roles, states and commands', () => {
    for (const [state, roles] of Object.entries(matrix.transitions)) {
      expect(LIFECYCLE).toContain(state)
      for (const r of roles) expect(isRole(r)).toBe(true)
    }
    for (const roles of Object.values(matrix.commands))
      for (const r of roles) expect(isRole(r)).toBe(true)
  })

  it('has a role for every state a theme can move into, and none for `draft`', () => {
    const reachable = new Set(Object.values(NEXT).flat())
    for (const state of reachable)
      expect(rolesFor({ transition: state }).length, state).toBeGreaterThan(0)
    expect(rolesFor({ transition: 'draft' })).toEqual([])
  })

  it('has roles for every command', () => {
    for (const c of COMMANDS) expect(rolesFor({ command: c }).length, c).toBeGreaterThan(0)
  })

  it('a submitter cannot approve, publish or roll back', () => {
    expect(authorize('submitter', { transition: 'approved' })).toBe(false)
    expect(authorize('submitter', { command: 'publish' })).toBe(false)
    expect(authorize('submitter', { command: 'rollback' })).toBe(false)
  })

  it('an approver cannot publish, and a publisher cannot approve', () => {
    expect(authorize('approver', { command: 'publish' })).toBe(false)
    expect(authorize('approver', { transition: 'published' })).toBe(false)
    expect(authorize('publisher', { transition: 'approved' })).toBe(false)
  })

  it('no role can both approve and publish a revision, so the second person is built in', () => {
    const approve = new Set(rolesFor({ transition: 'approved' }))
    const publish = new Set([
      ...rolesFor({ transition: 'published' }),
      ...rolesFor({ command: 'publish' }),
    ])
    expect([...approve].filter((r) => publish.has(r))).toEqual([])
  })

  it('an auditor can read and check, and change nothing', () => {
    expect(authorize('auditor', { command: 'read-audit' })).toBe(true)
    expect(authorize('auditor', { command: 'check' })).toBe(true)
    for (const c of ['put', 'publish', 'rollback'] as const)
      expect(authorize('auditor', { command: c })).toBe(false)
    for (const s of LIFECYCLE) expect(authorize('auditor', { transition: s })).toBe(false)
  })

  it('only a rollbacker or a publisher can roll back', () => {
    expect([...rolesFor({ command: 'rollback' })].sort()).toEqual(['publisher', 'rollbacker'])
  })

  it('refuses a role or action that does not exist', () => {
    expect(authorize('admin', { command: 'publish' })).toBe(false)
    expect(authorize('', { command: 'publish' })).toBe(false)
    expect(authorize('publisher', { command: 'delete' as never })).toBe(false)
    expect(authorize('publisher', { transition: 'nowhere' as never })).toBe(false)
  })

  it('lists the duties a high risk tenant keeps apart', () => {
    expect(SEPARATED_DUTIES).toEqual([
      ['submit', 'approve'],
      ['approve', 'publish'],
    ])
  })
})
