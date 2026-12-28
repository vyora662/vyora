import { SearchClient } from "@/components/search-client";
import { PageShell } from "@/components/ui";
import { getContentRepository } from "@/lib/repositories/content-repository";

export const dynamic = "force-dynamic";

export default async function SearchPage() {
  const catalog = await getContentRepository().searchContent();
  return (
    <PageShell title="Search">
      <SearchClient catalog={catalog} />
    </PageShell>
  );
}
