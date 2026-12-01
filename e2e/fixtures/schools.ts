// Synthetic school fixtures for E2E testing - NOT real data

export interface SchoolFixture {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'suspended';
  is_demo: boolean;
}

export interface UserFixture {
  id: string;
  email: string;
  password: string;
  full_name: string;
  role: 'director' | 'admin' | 'registrar' | 'accountant' | 'teacher' | 'dev';
  school_id: string | null;
  school_slug: string | null;
  is_active: boolean;
}

export const SCHOOL_A: SchoolFixture = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  name: 'Établissement Alpha',
  slug: 'etablissement-alpha',
  status: 'active',
  is_demo: false,
};

export const SCHOOL_B: SchoolFixture = {
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  name: 'Institut Bêta',
  slug: 'institut-beta',
  status: 'active',
  is_demo: false,
};

export const SCHOOL_C_SUSPENDED: SchoolFixture = {
  id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  name: 'Établissement Gamma (Suspendu)',
  slug: 'etablissement-gamma',
  status: 'suspended',
  is_demo: false,
};

export const SCHOOL_DEMO: SchoolFixture = {
  id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  name: 'École Démo',
  slug: 'ecole-demo',
  status: 'active',
  is_demo: true,
};

export const ALL_SCHOOLS = [SCHOOL_A, SCHOOL_B, SCHOOL_C_SUSPENDED, SCHOOL_DEMO];

export function generateUserFixtures(): Array<{
  id: string;
  email: string;
  password: string;
  full_name: string;
  role: 'director' | 'admin' | 'registrar' | 'accountant' | 'teacher' | 'dev';
  school_id: string | null;
  school_slug: string | null;
  is_active: boolean;
}> {
  const users: Array<{
    id: string;
    email: string;
    password: string;
    full_name: string;
    role: 'director' | 'admin' | 'registrar' | 'accountant' | 'teacher' | 'dev';
    school_id: string | null;
    school_slug: string | null;
    is_active: boolean;
  }> = [];
  const roles = [
    { role: 'director' as const, prefix: 'directeur' },
    { role: 'admin' as const, prefix: 'admin' },
    { role: 'registrar' as const, prefix: 'scolarite' },
    { role: 'accountant' as const, prefix: 'comptable' },
    { role: 'teacher' as const, prefix: 'enseignant' },
  ];

  const activeSchools = [SCHOOL_A, SCHOOL_B, SCHOOL_DEMO];
  let userCounter = 1;

  for (const school of activeSchools) {
    for (const { role, prefix } of roles) {
      users.push({
        id: `uuuuuuuu-uuuu-4uuu-8uuu-${String(userCounter).padStart(12, '0')}`,
        email: `${prefix}.${school.slug}@univia.test`,
        password: `TestPass123!${school.slug}`,
        full_name: `${prefix.charAt(0).toUpperCase() + prefix.slice(1)} ${school.name}`,
        role,
        school_id: school.id,
        school_slug: school.slug,
        is_active: true,
      });
      userCounter++;
    }
  }

  users.push({
    id: 'vvvvvvvv-vvvv-4vvv-8vvv-vvvvvvvvvvvv',
    email: 'dev@univia.test',
    password: 'DevPass123!',
    full_name: 'Développeur Principal',
    role: 'dev',
    school_id: null,
    school_slug: null,
    is_active: true,
  });

  users.push({
    id: 'wwwwwwww-wwww-4www-8www-wwwwwwwwwwww',
    email: 'admin.etablissement-gamma@univia.test',
    password: 'TestPass123!',
    full_name: 'Admin Gamma',
    role: 'admin',
    school_id: SCHOOL_C_SUSPENDED.id,
    school_slug: SCHOOL_C_SUSPENDED.slug,
    is_active: false,
  });

  return users;
}

export const USER_FIXTURES = generateUserFixtures();

export function getUser(role: 'director' | 'admin' | 'registrar' | 'accountant' | 'teacher' | 'dev', schoolSlug: string = SCHOOL_A.slug) {
  const user = USER_FIXTURES.find(u => u.role === role && u.school_slug === schoolSlug);
  if (!user) {
    throw new Error(`No user found for role=${role}, school=${schoolSlug}`);
  }
  return user;
}

export const SCHOOL_C_SUSPENDED_CONST = SCHOOL_C_SUSPENDED;
export const SCHOOL_DEMO_CONST = SCHOOL_DEMO;