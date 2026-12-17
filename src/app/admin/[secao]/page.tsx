import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ResourceManager } from "@/components/admin/resource-manager";
import { prisma } from "@/lib/prisma";
import { loadSection, sections } from "@/server/admin-sections";
import { requireAdmin } from "@/server/session";

type Props = PageProps<"/admin/[secao]">;

export default function SectionPage({ params }: Props) {
  return (
    <Suspense fallback={<p aria-busy="true">Carregando</p>}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<Props, "params">) {
  const { secao } = await params;
  await requireAdmin(`/admin/${secao}`);
  const section = Object.hasOwn(sections, secao) ? sections[secao] : undefined;
  if (!section) notFound();
  await connection();
  const data = await loadSection(prisma(), section);
  return (
    <>
      <h1 className="mb-6 font-display text-4xl">{section.title}</h1>
      <ResourceManager key={secao} resource={section.resource} noun={section.noun} {...data} />
    </>
  );
}
