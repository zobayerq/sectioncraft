import { redirect } from "react-router";

export const loader = async ({ params }) => {
  // Redirect old section detail routes to the new premium library details route
  return redirect(`/app/library/section/${params.slug}`);
};

export default function SectionPage() {
  return null;
}
