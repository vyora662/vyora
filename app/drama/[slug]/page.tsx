import { Detail } from "@/components/detail";

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ season?: string }> }) {
  return <Detail slug={(await params).slug} type="drama" season={Number((await searchParams).season) || 1} />;
}
