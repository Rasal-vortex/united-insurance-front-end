import PublicScroll from "@/components/website/public-scroll";
import PremiumCursor from "@/components/website/premium-cursor";

export default function WebsiteLayout({ children }) {
  return <PublicScroll><PremiumCursor />{children}</PublicScroll>;
}
