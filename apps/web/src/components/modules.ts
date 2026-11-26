import {
  ChatCircleText,
  CreditCard,
  ChartLine,
  FilmStrip,
  Image,
  Key,
  LinkSimple,
  UserFocus,
  UsersThree,
  type Icon,
} from "@phosphor-icons/react";
import type { ModuleName } from "@fraudguard/schemas";

export const moduleIcon: Record<ModuleName, Icon> = {
  transaction: ChartLine,
  payment: CreditCard,
  sms: ChatCircleText,
  otp: Key,
  url: LinkSimple,
  media_image: Image,
  media_video: FilmStrip,
  profile: UserFocus,
  impersonation: UsersThree,
};

export const moduleRoute: Record<ModuleName, string> = {
  transaction: "/financial/model",
  payment: "/financial/payment",
  sms: "/messages/sms",
  otp: "/messages/otp",
  url: "/messages/links",
  media_image: "/media",
  media_video: "/media",
  profile: "/social/account",
  impersonation: "/social/impersonation",
};
