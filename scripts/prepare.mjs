#!/usr/bin/env node
/**
 * Installs the git hooks after `pnpm install`, on developers' machines only. CI has no use for them, and inside
 * a CI container the checkout belongs to another user, so git refuses to run and the install would fail.
 */
import { execSync } from 'node:child_process'

if (!process.env.CI) execSync('lefthook install', { stdio: 'inherit' })
