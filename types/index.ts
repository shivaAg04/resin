export type OrderStatus =
  | "new"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export const ORDER_STATUSES: OrderStatus[] = [
  "new",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

export interface Category {
  id: string;
  code: string;
  name: string;
  slug: string;
  is_active: boolean;
  /** A parent groups other categories; it isn't tagged on products. */
  is_parent: boolean;
  parent_id: string | null;
  /** Shown in the homepage "Shop by Category" section, ordered by shop_grid_position. */
  in_shop_grid: boolean;
  shop_grid_position: number;
  show_on_home: boolean;
  home_position: number;
  image_url: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface BundleItem {
  product_id: string;
  name: string;
  slug: string;
  price: number;
  images: string[];
  quantity: number;
  reel_url: string | null;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  discount_amount: number;
  is_active: boolean;
  /** Marked by the admin; shown with a label and can't be bought. */
  out_of_stock?: boolean;
  images: string[];
  categories: Category[];
  sort_order: number;
  reel_url: string | null;
  reel_url_2?: string | null;
  is_customisable: boolean;
  allow_customer_image?: boolean;
  design_options?: string[];
  /** Image URL per design, same index as design_options ("" = none). */
  design_images?: string[];
  keywords?: string[];
  show_in_new: boolean;
  /** See lib/products/badges.ts. Missing on rows read before migration 0012. */
  badges: string[];
  whats_included: string | null;
  bundle_items: BundleItem[];
  created_at: string;
  updated_at: string;
}

export type ProductInput = {
  name: string;
  slug?: string;
  description: string;
  price: number;
  categoryIds: string[];
  is_active: boolean;
  outOfStock?: boolean;
  images: string[];
  reelUrl?: string;
  reelUrl2?: string;
  keywords?: string[];
  bundleItemIds?: string[];
  discountAmount?: number;
  isCustomisable?: boolean;
  allowCustomerImage?: boolean;
  designOptions?: { name: string; image: string }[];
  showInNew?: boolean;
  badges?: string[];
  whatsIncluded?: string;
};

export interface Reel {
  id: string;
  /** Instagram link; optional once a video is uploaded. */
  url: string | null;
  /** Uploaded video (R2) played in place on the homepage. */
  video_url: string | null;
  /** Cover frame shown before the video plays. */
  poster_url: string | null;
  caption: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductReview {
  id: string;
  product_id: string;
  customer_name: string;
  rating: number;
  review_text: string | null;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Testimonial {
  id: string;
  customer_name: string;
  rating: number;
  review_text: string | null;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type PaymentMethod = "cod" | "online";
export type PaymentStatus = "pending" | "paid" | "failed";

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  whatsapp_number: string;
  address: string;
  city: string;
  state: string | null;
  pincode: string;
  instagram_username: string | null;
  special_instructions: string | null;
  total_amount: number;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  customer_customization?: string | null;
  customer_image_url?: string | null;
}

export interface OrderWithItems extends Order {
  order_items: OrderItem[];
}
