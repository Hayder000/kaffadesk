import type { DemoUser, UserRole } from '@/types/domain';

export const DEMO_USERS: Record<UserRole, DemoUser> = {
  owner: {
    id: 'user-owner',
    email: 'owner@nabd-demo.jo',
    password: 'KaffaDemo2026',
    role: 'owner',
    nameAr: 'طارق الحوامدة',
    nameEn: 'Tariq Al-Hawamdeh',
    titleAr: 'المدير العام والمالك',
    titleEn: 'Managing Owner',
  },
  accountant: {
    id: 'user-accountant',
    email: 'accountant@nabd-demo.jo',
    password: 'KaffaDemo2026',
    role: 'accountant',
    nameAr: 'رنا الكيلاني',
    nameEn: 'Rana Al-Kilani',
    titleAr: 'محاسبة أولى',
    titleEn: 'Senior Accountant',
  },
  viewer: {
    id: 'user-viewer',
    email: 'viewer@nabd-demo.jo',
    password: 'KaffaDemo2026',
    role: 'viewer',
    nameAr: 'يزن المومني',
    nameEn: 'Yazan Al-Momani',
    titleAr: 'مراقب مالي (قراءة فقط)',
    titleEn: 'Financial Observer (Read-only)',
  },
};

export const DEMO_USER_LIST: DemoUser[] = [
  DEMO_USERS.owner,
  DEMO_USERS.accountant,
  DEMO_USERS.viewer,
];
