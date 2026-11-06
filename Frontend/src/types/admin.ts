import type { BudgetLevel, Destination, TravelPackage } from "./travel";

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  country?: string;
  avatarColor: string;
  role: "user" | "admin";
  createdAt: string;
  bookingCount: number;
}

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";

export interface AdminBooking {
  id: string;
  userId: string;
  packageId: string;
  packageTitle: string;
  travelers: number;
  startDate: string;
  totalPriceNPR: number;
  status: BookingStatus;
  createdAt: string;
  fullName: string;
  email: string;
  phone: string;
  notes?: string;
  cancelledAt?: string;
  cancelReason?: string;
}

export type EnquiryStatus = "pending" | "contacted" | "confirmed" | "closed";

export interface Enquiry {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  destinationId?: string;
  travelers: number;
  durationDays: number;
  budgetLevel?: BudgetLevel;
  interests: string[];
  travelMonth?: string;
  message: string;
  status: EnquiryStatus;
  adminNote?: string;
  createdAt: string;
}

export type AdminDestination = Destination & { isActive: boolean };
export type AdminPackage = TravelPackage & { isActive: boolean };

export interface AnalyticsData {
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  completedBookings: number;
  bookedValueNPR: number;
  popularDestinations: { destinationId: string; name: string; count: number }[];
  popularPackages: { packageId: string; title: string; count: number }[];
  bookingsByMonth: { month: string; count: number }[];
  tripLengthDistribution: { durationDays: number; count: number }[];
}
