// API Access Types

export interface APIKey {
  id: string;
  userId: string;
  organizationId?: string;
  
  // Key details
  name: string;
  key: string;
  secret: string;
  
  // Permissions
  permissions: APIPermission[];
  
  // Rate limiting
  rateLimit: number; // requests per minute
  rateLimitPeriod: 'minute' | 'hour' | 'day';
  
  // Usage
  totalRequests: number;
  lastUsed?: Date;
  
  // Status
  active: boolean;
  expiresAt?: Date;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
}

export type APIPermission = 
  | 'read:invoices'
  | 'write:invoices'
  | 'read:customers'
  | 'write:customers'
  | 'read:products'
  | 'write:products'
  | 'read:reports'
  | 'read:analytics'
  | 'webhook:receive';

export interface APIRequest {
  id: string;
  apiKeyId: string;
  userId: string;
  
  // Request details
  method: string;
  endpoint: string;
  statusCode: number;
  responseTime: number; // ms
  
  // IP & User Agent
  ipAddress: string;
  userAgent: string;
  
  // Timestamp
  timestamp: Date;
}

export interface WebhookConfig {
  id: string;
  userId: string;
  
  // Webhook details
  url: string;
  events: WebhookEvent[];
  
  // Security
  secret: string;
  
  // Status
  active: boolean;
  
  // Stats
  successCount: number;
  failureCount: number;
  lastTriggered?: Date;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
}

export type WebhookEvent =
  | 'invoice.created'
  | 'invoice.updated'
  | 'invoice.paid'
  | 'customer.created'
  | 'customer.updated'
  | 'payment.received'
  | 'quotation.accepted';

// API Response format
export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

// Rate limit info
export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: Date;
}

// Helper function to generate API key
export function generateAPIKey(): string {
  return 'gst_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export function generateAPISecret(): string {
  return 'secret_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}
