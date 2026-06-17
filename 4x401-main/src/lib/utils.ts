import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function generateId(prefix: string): string {
  const random = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
  return `${prefix}${random}`;
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    'documents_pending': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    'documents_received': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    'documents_verified': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    'application_created': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    'submitted': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
    'under_process': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    'query_raised': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    'resubmitted': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200',
    'approved': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200',
    'completed': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    'delivered': 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200',
    'unpaid': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    'partial_paid': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    'paid': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    'refunded': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    'pending': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    'rejected': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    'new': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    'assigned': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
    'in_progress': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    'converted': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    'closed': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    'overdue': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    'active': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    'inactive': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
  };
  return colors[status] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
}

export function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    'super_admin': 'Super Admin',
    'distributor': 'Distributor',
    'retailer': 'Retailer',
    'staff': 'Staff',
  };
  return labels[role] || role;
}

export function getPaymentMethodLabel(method: string): string {
  const labels: Record<string, string> = {
    'cash': 'Cash',
    'upi': 'UPI',
    'bank_transfer': 'Bank Transfer',
    'cheque': 'Cheque',
    'card': 'Card',
    'wallet': 'Wallet',
  };
  return labels[method] || method;
}
