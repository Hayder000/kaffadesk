import type { UserRole } from '@/types/domain';

export interface RolePermissions {
  canCreateInvoice: boolean;
  canEditInvoice: boolean;
  canChangeInvoiceStatus: boolean;
  canCancelInvoice: boolean;
  canManageCustomers: boolean;
  canExportCsv: boolean;
  canEditSettings: boolean;
  canResetDemo: boolean;
  isReadOnly: boolean;
}

export function getPermissions(role: UserRole | undefined): RolePermissions {
  if (role === 'owner') {
    return {
      canCreateInvoice: true,
      canEditInvoice: true,
      canChangeInvoiceStatus: true,
      canCancelInvoice: true,
      canManageCustomers: true,
      canExportCsv: true,
      canEditSettings: true,
      canResetDemo: true,
      isReadOnly: false,
    };
  }
  if (role === 'accountant') {
    return {
      canCreateInvoice: true,
      canEditInvoice: true,
      canChangeInvoiceStatus: true,
      canCancelInvoice: true,
      canManageCustomers: true,
      canExportCsv: true,
      canEditSettings: false,
      canResetDemo: false,
      isReadOnly: false,
    };
  }
  return {
    canCreateInvoice: false,
    canEditInvoice: false,
    canChangeInvoiceStatus: false,
    canCancelInvoice: false,
    canManageCustomers: false,
    canExportCsv: true,
    canEditSettings: false,
    canResetDemo: false,
    isReadOnly: true,
  };
}
