import { Metadata } from "next";
import { notFound } from "next/navigation";
import { animeApi } from "@/lib/api";
import { AnimeDetailClient } from "@/components/anime/AnimeDetailClient";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const anime = await animeApi.getById(Number(id));
    return {
      title: anime.name,
      description: anime.synopsis ? anime.synopsis.slice(0, 160) : `${anime.name} — anime details and recommendations on AnimeLexicon.`,
      openGraph: {
        title: `${anime.name} | AnimeLexicon`,
        description: anime.synopsis?.slice(0, 200) || "",
        images: anime.image_url ? [{ url: anime.image_url }] : [],
      },
    };
  } catch {
    return { title: "Anime | AnimeLexicon" };
  }
}

export default async function AnimePage({ params }: Props) {
  const { id } = await params;
  const animeId = Number(id);

  if (isNaN(animeId)) notFound();

  let anime = null;
  try {
    anime = await animeApi.getById(animeId);
  } catch {
    notFound();
  }

  return <AnimeDetailClient anime={anime} />;
}
