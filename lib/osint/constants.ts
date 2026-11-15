import {
  HandleVerification,
  RelationshipType,
  TargetCategory,
  TargetPriority,
  TargetStatus,
} from '../osint-types';

export interface LabeledOption<T extends string> {
  value: T;
  label: string;
}

export type BadgeColor = 'emerald' | 'cyan' | 'amber' | 'rose' | 'slate' | 'purple';

export interface BadgePresentation {
  label: string;
  color: BadgeColor;
  variant: 'hairline' | 'subtle' | 'unboxed';
  dot?: boolean;
}

export const TARGET_CATEGORIES: LabeledOption<TargetCategory>[] = [
  { value: 'individual', label: 'Individual Person' },
  { value: 'company', label: 'Company / Corporate' },
  { value: 'syndicate', label: 'Syndicate / Group' },
  { value: 'asset', label: 'Asset / Infrastructure' },
  { value: 'unknown', label: 'Unknown / Unclassified' },
];

export const TARGET_STATUSES: LabeledOption<TargetStatus>[] = [
  { value: 'active', label: 'Active Investigation' },
  { value: 'surveillance', label: 'Under Surveillance' },
  { value: 'monitored', label: 'Monitored (Passive)' },
  { value: 'flagged', label: 'Flagged High Risk' },
  { value: 'cold', label: 'Cold Lead' },
  { value: 'archived', label: 'Archived Dossier' },
];

export const TARGET_PRIORITIES: LabeledOption<TargetPriority>[] = [
  { value: 'critical', label: 'Priority 1 - Critical' },
  { value: 'high', label: 'Priority 2 - High' },
  { value: 'medium', label: 'Priority 3 - Medium' },
  { value: 'low', label: 'Priority 4 - Low' },
];

export const RELATIONSHIP_TYPES: LabeledOption<RelationshipType>[] = [
  { value: 'collaborator', label: 'Collaborator' },
  { value: 'member_of', label: 'Member Of' },
  { value: 'operates', label: 'Operates' },
  { value: 'aliases_as', label: 'Aliases As' },
  { value: 'parent_company_of', label: 'Parent Company Of' },
  { value: 'shared_infrastructure', label: 'Shared Infrastructure' },
  { value: 'reported_associate', label: 'Reported Associate' },
];

export const HANDLE_VERIFICATIONS: LabeledOption<HandleVerification>[] = [
  { value: 'verified', label: 'Verified' },
  { value: 'suspected', label: 'Suspected' },
  { value: 'impersonator', label: 'Impersonator' },
];

export const STATUS_BADGE_CONFIG: Record<TargetStatus, BadgePresentation> = {
  active: { label: 'ACTIVE', color: 'emerald', variant: 'hairline', dot: true },
  surveillance: { label: 'SURVEILLANCE', color: 'amber', variant: 'hairline', dot: true },
  flagged: { label: 'FLAGGED', color: 'rose', variant: 'hairline', dot: true },
  monitored: { label: 'MONITORED', color: 'cyan', variant: 'hairline', dot: true },
  cold: { label: 'COLD', color: 'slate', variant: 'hairline', dot: false },
  archived: { label: 'ARCHIVED', color: 'slate', variant: 'hairline', dot: false },
};

export const PRIORITY_BADGE_CONFIG: Record<TargetPriority, BadgePresentation> = {
  critical: { label: 'P-1 CRITICAL', color: 'rose', variant: 'subtle' },
  high: { label: 'P-2 HIGH', color: 'amber', variant: 'subtle' },
  medium: { label: 'P-3 MED', color: 'slate', variant: 'subtle' },
  low: { label: 'P-4 LOW', color: 'slate', variant: 'unboxed' },
};

export const VERIFICATION_BADGE_CONFIG: Record<HandleVerification, BadgePresentation> = {
  verified: { label: 'VERIFIED', color: 'emerald', variant: 'hairline', dot: true },
  impersonator: { label: 'IMPERSONATOR', color: 'rose', variant: 'hairline', dot: true },
  suspected: { label: 'SUSPECTED', color: 'amber', variant: 'hairline', dot: false },
};

export const SAMPLE_AVATAR_LINKS = [
  {
    label: 'Analyst Profile',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=256&auto=format&fit=crop&q=80',
  },
  {
    label: 'Executive Female',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=256&auto=format&fit=crop&q=80',
  },
  {
    label: 'Corporate HQ',
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=256&auto=format&fit=crop&q=80',
  },
  {
    label: 'Abstract Syndicate',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=256&auto=format&fit=crop&q=80',
  },
] as const;
