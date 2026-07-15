// API entity shapes (dates arrive as ISO strings over JSON)

export type UserRole = "user" | "moderator" | "admin";
export type UserStatus = "active" | "suspended";

/** The logged-in user's own account (from /auth/me). */
export interface User {
  id: string;
  fullName: string;
  emailAddress: string;
  phoneNumber: string;
  isEmailAddressVerified: boolean;
  role: UserRole;
  status: UserStatus;
  avatarUrl: string | null;
  bio: string | null;
  location: string | null;
  sellerVerified: boolean;
  createdAt: string;
}

/** What anyone can see about a user (from /users/:id). */
export interface PublicProfile {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  bio: string | null;
  location: string | null;
  ratingAverage: number | null;
  ratingCount: number;
  completedTransactionCount: number;
  sellerVerified: boolean;
  memberSince: string;
}

/** Admin view of a user (from /admin/users). */
export interface AdminUser extends Omit<User, "sellerVerified"> {
  suspendedAt: string | null;
  suspensionReason: string | null;
  balance: number;
}

// ---- wallet ----

export type WalletTransactionType =
  | "admin_credit"
  | "admin_debit"
  | "bid_capture"
  | "escrow_release"
  | "escrow_refund"
  | "platform_fee";

export interface Wallet {
  balance: number;
  /** locked while leading auctions */
  held: number;
  available: number;
}

export interface WalletTransaction {
  id: string;
  type: WalletTransactionType;
  amount: number;
  balanceAfter: number;
  note: string | null;
  listingId: string | null;
  createdAt: string;
}

export const WALLET_TRANSACTION_LABELS: Record<
  WalletTransactionType,
  string
> = {
  admin_credit: "Funds added",
  admin_debit: "Funds deducted",
  bid_capture: "Auction payment (to escrow)",
  escrow_release: "Sale payout",
  escrow_refund: "Refund",
  platform_fee: "Platform fee",
};

export type EscrowStatus = "held" | "released" | "refunded";

export interface Escrow {
  id: string;
  amount: number;
  status: EscrowStatus;
  listing: { id: string; title: string };
  buyer: { id: string; fullName: string; emailAddress: string };
  seller: { id: string; fullName: string; emailAddress: string };
  resolvedAt: string | null;
  createdAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// ---- orders (post-auction transactions) ----

export type OrderPaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type OrderShippingStatus = "not_shipped" | "shipped" | "delivered";
export type OrderStatus = "active" | "completed" | "cancelled";

export interface OrderParty {
  id: string;
  fullName: string;
}

export interface Order {
  id: string;
  listing: { id: string; title: string; imageUrl: string | null };
  buyer: OrderParty;
  seller: OrderParty;
  finalPrice: number;
  paymentStatus: OrderPaymentStatus;
  shippingStatus: OrderShippingStatus;
  status: OrderStatus;
  trackingInfo: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
  createdAt: string;
  /** the viewer's side of this order */
  role: "buyer" | "seller";
  /** true once the order is completed and the viewer may review */
  canReview: boolean;
}

export const ORDER_PAYMENT_LABELS: Record<OrderPaymentStatus, string> = {
  pending: "Payment pending",
  paid: "Paid — held in escrow",
  failed: "Payment failed",
  refunded: "Refunded",
};

export const ORDER_SHIPPING_LABELS: Record<OrderShippingStatus, string> = {
  not_shipped: "Not shipped",
  shipped: "Shipped",
  delivered: "Delivered",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  active: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

// ---- messaging ----

export interface OrderMessage {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
  /** true when the viewer sent this message */
  mine: boolean;
}

export interface ListingQuestion {
  id: string;
  askerId: string;
  askerName: string;
  question: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
}

// ---- reviews & ratings ----

export interface Review {
  id: string;
  orderId: string;
  author: { id: string; fullName: string };
  subjectId: string;
  authorRole: "buyer" | "seller";
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface RatingSummary {
  average: number;
  count: number;
}

// ---- reports (trust & safety) ----

export type ReportTargetType = "listing" | "user";

export type ReportReason =
  | "prohibited_item"
  | "counterfeit"
  | "fraud_scam"
  | "inappropriate"
  | "spam"
  | "harassment"
  | "other";

export type ReportStatus = "open" | "reviewing" | "resolved" | "dismissed";

export interface Report {
  id: string;
  reporter: { id: string; fullName: string };
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  resolutionNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  prohibited_item: "Prohibited or illegal item",
  counterfeit: "Counterfeit or fake",
  fraud_scam: "Fraud or scam",
  inappropriate: "Inappropriate content",
  spam: "Spam or misleading",
  harassment: "Harassment or abuse",
  other: "Something else",
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  open: "Open",
  reviewing: "Reviewing",
  resolved: "Resolved",
  dismissed: "Dismissed",
};

export interface BidFlag {
  id: string;
  listing: { id: string; title: string };
  bidder: { id: string; fullName: string };
  seller: { id: string; fullName: string };
  reason: "shared_ip";
  status: "open" | "reviewed";
  createdAt: string;
}

// ---- disputes ----

export type DisputeReason =
  | "item_not_received"
  | "not_as_described"
  | "payment_issue"
  | "other";

export type DisputeStatus = "open" | "under_review" | "resolved" | "rejected";

export interface Dispute {
  id: string;
  orderId: string;
  listing: { id: string; title: string };
  openedBy: { id: string; fullName: string };
  reason: DisputeReason;
  details: string;
  status: DisputeStatus;
  resolutionNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export const DISPUTE_REASON_LABELS: Record<DisputeReason, string> = {
  item_not_received: "Item not received",
  not_as_described: "Not as described",
  payment_issue: "Payment issue",
  other: "Other",
};

export const DISPUTE_STATUS_LABELS: Record<DisputeStatus, string> = {
  open: "Open",
  under_review: "Under review",
  resolved: "Resolved",
  rejected: "Rejected",
};

// ---- audit log ----

export interface AuditLog {
  id: string;
  actor: { id: string; fullName: string };
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, unknown> | null;
  createdAt: string;
}

// ---- analytics ----

export interface SellerListingMetric {
  listingId: string;
  title: string;
  status: ListingStatus;
  views: number;
  bids: number;
  watches: number;
  conversionPercent: number;
  sold: boolean;
  finalPrice: number | null;
}

export interface SellerAnalytics {
  totals: {
    listings: number;
    views: number;
    bids: number;
    watches: number;
    sold: number;
    gmv: number;
    conversionPercent: number;
  };
  listings: SellerListingMetric[];
}

export interface CategoryPerformance {
  name: string;
  activeListings: number;
  sold: number;
  gmv: number;
}

export interface AdminAnalytics {
  gmv: number;
  activeAuctions: number;
  totalUsers: number;
  dau: number;
  wau: number;
  totalOrders: number;
  openDisputes: number;
  disputeRatePercent: number;
  categories: CategoryPerformance[];
}

// ---- categories / settings / bid tiers ----

export interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  children: CategoryNode[];
}

export interface CategoryFlat {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSettings {
  preModerationEnabled: boolean;
  platformFeePercent: number;
  defaultAntiSnipeWindowSecs: number | null;
  defaultAntiSnipeExtensionSecs: number | null;
}

export interface BidTier {
  upToAmount: number | null;
  increment: number;
}

// ---- seller verification ----

export type KycDocumentType =
  | "citizenship"
  | "passport"
  | "driver_license"
  | "national_id";
export type VerificationStatus = "pending" | "approved" | "rejected";

export interface Verification {
  id: string;
  documentType: KycDocumentType;
  status: VerificationStatus;
  rejectionReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface VerificationReviewItem extends Verification {
  user: {
    id: string;
    fullName: string;
    emailAddress: string;
    avatarUrl: string | null;
  };
}

export const KYC_DOCUMENT_LABELS: Record<KycDocumentType, string> = {
  citizenship: "Citizenship card",
  passport: "Passport",
  driver_license: "Driver's license",
  national_id: "National ID",
};

// ---- listings ----

export type ListingCondition =
  | "new"
  | "like_new"
  | "used_good"
  | "used_fair"
  | "for_parts";
export type ListingStatus =
  | "draft"
  | "pending_review"
  | "rejected"
  | "scheduled"
  | "active"
  | "ended"
  | "sold"
  | "cancelled";
export type ShippingMethod = "pickup" | "courier" | "pickup_or_courier";
export type ShippingPayer = "buyer" | "seller";
export type ListingSort =
  | "newest"
  | "ending_soon"
  | "price_asc"
  | "price_desc"
  | "most_bids"
  | "relevance";

export interface WatchState {
  watched: boolean;
  watcherCount: number;
}

export interface ListingImage {
  id: string;
  url: string;
  thumbnailUrl: string;
  sortOrder: number;
}

export interface SellerCard {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  location: string | null;
  sellerVerified: boolean;
  ratingAverage: number | null;
  ratingCount: number;
  completedTransactionCount: number;
}

export interface Listing {
  id: string;
  title: string;
  description: string | null;
  category: { id: string; name: string; slug: string } | null;
  condition: ListingCondition | null;
  startingPrice: number | null;
  currentPrice: number | null;
  buyNowPrice: number | null;
  hasReserve: boolean;
  reserveMet: boolean | null;
  bidCount: number;
  status: ListingStatus;
  scheduledStartAt: string | null;
  startedAt: string | null;
  endsAt: string | null;
  antiSnipeWindowSecs: number | null;
  antiSnipeExtensionSecs: number | null;
  location: string | null;
  shippingMethod: ShippingMethod | null;
  shippingPayer: ShippingPayer | null;
  shippingCost: number | null;
  images: ListingImage[];
  seller: SellerCard;
  /** whether the viewer watches this listing; null when anonymous */
  watched: boolean | null;
  createdAt: string;
  // owner/staff-only fields
  reservePrice?: number | null;
  durationHours?: number | null;
  rejectionReason?: string | null;
}

// ---- bids ----

/** Public leaderboard row — one entry per bidder, identity masked. */
export interface LeaderboardEntry {
  bidderAlias: string;
  isYou: boolean;
  /** the bidder's highest visible amount (never their private max) */
  amount: number;
  isLeading: boolean;
  lastBidAt: string;
}

/** The viewer-specific bidding state of a listing. */
export interface BidContext {
  listingId: string;
  currentPrice: number | null;
  bidCount: number;
  bidderCount: number;
  endsAt: string | null;
  /** null when the auction is not open for bids */
  minNextBid: number | null;
  hasReserve: boolean;
  reserveMet: boolean | null;
  isLeading: boolean;
  myMaxAmount: number | null;
  /** the viewer's spendable wallet balance; null when anonymous */
  myAvailable: number | null;
}

/** Staff bid view — real identity, private ceiling, retraction state. */
export interface StaffBid {
  id: string;
  seq: number;
  bidder: { id: string; fullName: string; emailAddress: string };
  amount: number;
  maxAmount: number | null;
  isAuto: boolean;
  status: "active" | "retracted";
  retractedAt: string | null;
  retractionReason: string | null;
  createdAt: string;
}

export const CONDITION_LABELS: Record<ListingCondition, string> = {
  new: "New",
  like_new: "Like new",
  used_good: "Used – good",
  used_fair: "Used – fair",
  for_parts: "For parts",
};

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  draft: "Draft",
  pending_review: "In review",
  rejected: "Rejected",
  scheduled: "Scheduled",
  active: "Live",
  ended: "Ended",
  sold: "Sold",
  cancelled: "Cancelled",
};

export const SHIPPING_METHOD_LABELS: Record<ShippingMethod, string> = {
  pickup: "Pickup only",
  courier: "Courier only",
  pickup_or_courier: "Pickup or courier",
};

// Mirrors notificationTypeEnum on the server.
export type NotificationType =
  | "welcome"
  | "outbid"
  | "ending_soon"
  | "auction_won"
  | "auction_lost"
  | "listing_approved"
  | "listing_rejected"
  | "seller_approved"
  | "seller_rejected"
  | "new_message"
  | "dispute_update"
  | "payment_status_changed"
  | "order_placed"
  | "review_received"
  | "report_update";

export interface NotificationData {
  url?: string;
  listingId?: string;
  orderId?: string;
  [key: string]: unknown;
}

// Named AppNotification to avoid clashing with the DOM `Notification`.
export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: NotificationData | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  emailEnabled: boolean;
  mutedInApp: NotificationType[];
  mutedEmail: NotificationType[];
}

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  welcome: "Welcome & onboarding",
  outbid: "Outbid alerts",
  ending_soon: "Ending soon reminders",
  auction_won: "Auction won",
  auction_lost: "Auction ended without a win",
  listing_approved: "Listing approved",
  listing_rejected: "Listing needs changes",
  seller_approved: "Seller verification approved",
  seller_rejected: "Seller verification rejected",
  new_message: "New messages",
  dispute_update: "Dispute updates",
  payment_status_changed: "Payment status",
  order_placed: "Orders",
  review_received: "Reviews received",
  report_update: "Report updates",
};

/** Formats integer NPR as "Rs 1,240". */
export function formatPrice(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "—";
  return `Rs ${amount.toLocaleString("en-IN")}`;
}
