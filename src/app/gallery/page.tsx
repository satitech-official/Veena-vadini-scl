import { GalleryPage } from "@/components/gallery/gallery-page";
import { createPageMetadata } from "@/config/site-metadata";

export const metadata = createPageMetadata({
  title: "Gallery",
  description: "Explore photographs of classroom learning, student activities, cultural celebrations and achievements at Veena Vadini Public School.",
  pathname: "/gallery",
});

export default function Gallery() {
  return <GalleryPage />;
}
