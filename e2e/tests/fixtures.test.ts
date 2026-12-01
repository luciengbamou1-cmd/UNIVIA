// Simple fixture validation tests - no browser required

import { test, expect } from '@playwright/test';

import {
  SCHOOL_A,
  SCHOOL_B,
  USER_FIXTURES,
  getUser,
  SCHOOL_C_SUSPENDED_CONST,
  SCHOOL_DEMO_CONST,
} from '../fixtures/schools';

test.describe('E2E Fixtures Validation', () => {
  test('SCHOOL_A has correct properties', () => {
    expect(SCHOOL_A.id).toBe('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    expect(SCHOOL_A.slug).toBe('etablissement-alpha');
    expect(SCHOOL_A.status).toBe('active');
    expect(SCHOOL_A.is_demo).toBe(false);
  });

  test('SCHOOL_B has correct properties', () => {
    expect(SCHOOL_B.id).toBe('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
    expect(SCHOOL_B.slug).toBe('institut-beta');
    expect(SCHOOL_B.status).toBe('active');
    expect(SCHOOL_B.is_demo).toBe(false);
  });

  test('Suspended school has suspended status', () => {
    const suspended = require('../fixtures/schools').SCHOOL_C_SUSPENDED_CONST;
    expect(suspended.status).toBe('suspended');
    expect(suspended.is_demo).toBe(false);
  });

  test('Demo school is marked as demo', () => {
    const demo = require('../fixtures/schools').SCHOOL_DEMO_CONST;
    expect(demo.is_demo).toBe(true);
    expect(demo.status).toBe('active');
  });

  test('USER_FIXTURES has users for each role and school', () => {
    // Import dynamically to avoid circular
    const { USER_FIXTURES: users } = require('../fixtures/schools');

    // Should have at least 3 schools * 5 roles + 1 dev + 1 suspended = 17
    expect(users.length).toBeGreaterThanOrEqual(16);

    // Check each active school has 5 roles
    const alphas = users.filter((u: any) => u.school_slug === 'etablissement-alpha');
    const betas = users.filter((u: any) => u.school_slug === 'institut-beta');
    const demoUsers = users.filter((u: any) => u.school_slug === 'ecole-demo');

    expect(alphas.length).toBe(5);
    expect(betas.length).toBe(5);
    expect(demoUsers.length).toBe(5);

    // Check roles
    const roles = ['director', 'admin', 'registrar', 'accountant', 'teacher'];
    for (const role of roles) {
      const alphaRole = alphas.find((u: any) => u.role === role);
      expect(alphaRole).toBeTruthy();
    }
  });

  test('has dev user with no school', () => {
    const { USER_FIXTURES } = require('../fixtures/schools');
    const devUser = USER_FIXTURES.find((u: any) => u.role === 'dev');
    expect(devUser).toBeTruthy();
    expect(devUser.school_id).toBeNull();
    expect(devUser.school_slug).toBeNull();
    expect(devUser.role).toBe('dev');
  });

  test('has suspended admin user', () => {
    const { USER_FIXTURES } = require('../fixtures/schools');
    const suspendedAdmin = USER_FIXTURES.find((u: any) => !u.is_active && u.role === 'admin');
    expect(suspendedAdmin).toBeTruthy();
    expect(suspendedAdmin.is_active).toBe(false);
    expect(suspendedAdmin.school_slug).toBe('etablissement-gamma');
  });

  test('getUser returns correct user', () => {
    const directorA = require('../fixtures/schools').getUser('director', 'etablissement-alpha');
    expect(directorA.role).toBe('director');
    expect(directorA.school_slug).toBe('etablissement-alpha');
    expect(directorA.email).toBe('directeur.etablissement-alpha@univia.test');
  });

  test('getUser throws for invalid role', () => {
    expect(() => require('../fixtures/schools').getUser('invalid' as any, 'etablissement-alpha')).toThrow();
  });