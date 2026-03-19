export type ModelTag = 'hot' | 'recommended' | 'new' | 'deprecated';
export type BillingMode = 'token_based' | 'per_request' | 'duration_based';
export type OriginalCurrency = 'USD' | 'CNY';
export type SiteType = 'domestic' | 'overseas';

export interface PriceTier {
  threshold: number;
  pricePerMillion: number;
}

export interface Model {
  id: string;
  modelName: string;
  displayName: string;
  description: string;
  descriptionZh: string;
  provider: string;
  category: string;
  tier: string;
  mode: string;
  contextWindow: number;
  maxOutput: number;
  originalCurrency: OriginalCurrency;
  // Base prices (flat rate, or the first tier price)
  inputPrice: number;
  outputPrice: number;
  cachedReadPrice: number;
  cachedWritePrice: number;
  imageOutputPrice: number;
  audioInputPrice: number;
  audioOutputPrice: number;
  audioCachedReadPrice: number;
  // Tiered pricing (optional, sorted by threshold ascending)
  inputPriceTiers: PriceTier[];
  outputPriceTiers: PriceTier[];
  cachedReadPriceTiers: PriceTier[];
  cachedWritePriceTiers: PriceTier[];
  billingMode: BillingMode;
  costPerRequest: number;
  isActive: boolean;
  isFree: boolean;
  isPublic: boolean;
  tags: ModelTag[];
  capabilityCategories: string[];
  inputModalities: string[];
  outputModalities: string[];
  modelSeries: string;
  createdAt: string;
  updatedAt: string;
}

export interface PriceTemplate {
  id: string;
  name: string;
  description: string;
  inputPrice: number;
  outputPrice: number;
  cachedReadPrice: number;
  cachedWritePrice: number;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  changes?: Record<string, { old: any; new: any }>;
}

export interface ConfigSnapshot {
  id: string;
  timestamp: string;
  user: string;
  description: string;
  modelCount: number;
}

export interface ModelQuota {
  id: string;
  modelName: string;
  dailyLimit: number;
  currentUsage: number;
  isActive: boolean;
  description: string;
}

export interface Operation {
  id: string;
  operationName: string;
  displayName: string;
  provider: string;
  category: string;
  billingMode: BillingMode;
  costPerRequest: number;
  isActive: boolean;
  isFree: boolean;
}

export interface Notification {
  id: string;
  title: string;
  content: string;
  type: 'activity_promotion' | 'system_announcement';
  target: 'all' | 'specific';
  targetUserIds?: string[];
  status: 'draft' | 'scheduled' | 'sent' | 'cancelled';
  scheduledAt?: string;
  sentAt?: string;
  recipientCount: number;
  createdAt: string;
}

export interface BugFeedback {
  id: string;
  bugType: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  contactInfo: string;
  createdAt: string;
}

export interface Campaign {
  id: string;
  campaignCode: string;
  campaignName: string;
  userCount: number;
  actualUserCount: number;
  amountPerUser: number;
  totalAmount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  description: string;
  createdAt: string;
  users?: CampaignUser[];
}

export interface CampaignUser {
  userId: string;
  username: string;
  email: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
}

export interface ImportPreview {
  toCreate: Model[];
  toUpdate: Array<{ existing: Model; incoming: Model }>;
  toSkip: Model[];
}
