export type Category =
  | "sports" | "concert" | "food" | "business" | "hangout" | "carshow" | "coffee" | "nightlife" | "other";

export type FeedEvent = {
  id: string;
  host_id: string;
  host_name: string;
  title: string;
  description: string;
  category: Category;
  icon: string | null;
  visibility: "public" | "private";
  starts_at: string;
  ends_at: string;
  area_name: string;
  lat: number;
  lng: number;
  rules: string[];
  tags: string[];
  capacity: number | null;
  going_count: number;
  video_count: number;
  latest_video_at: string | null;
};

export type ReservationStatus = "going" | "requested" | "approved" | "declined";

export type Reservation = {
  event_id: string;
  user_id: string;
  arrive_at: string | null;
  party_size: number;
  note: string;
  status: ReservationStatus;
};
