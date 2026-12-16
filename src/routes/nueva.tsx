import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { ProfileForm } from "@/components/game/ProfileForm";
import { Headline, Wordmark } from "@/components/game/ui";
import { saveCreds } from "@/hooks/use-room";
import { createRoomFn } from "@/lib/game.functions";

export const Route = createFileRoute("/nueva")({
  head: () => ({
    meta: [
      { title: "Crear sala · ¡Pero qué dices!" },
      {
        name: "description",
        content: "Pon tu nombre, crea una sala y comparte el enlace para jugar con tu gente.",
      },
      { property: "og:title", content: "Crear sala · ¡Pero qué dices!" },
      {
        property: "og:description",
        content: "Crea una sala y comparte el enlace para jugar con tu gente.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewRoom,
});

function NewRoom() {
  const navigate = useNavigate();
  const create = useServerFn(createRoomFn);
  const mutation = useMutation({
    mutationFn: (profile: { name: string; country: string }) => create({ data: profile }),
    onSuccess: async (res) => {
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      saveCreds(res.code, { id: res.playerId, token: res.token });
      await navigate({ to: "/sala/$code", params: { code: res.code } });
    },
    onError: () => toast.error("No se pudo crear la sala. Inténtalo de nuevo."),
  });

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex justify-center px-4 py-[17px]">
        <Wordmark />
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-10 px-4 py-10 sm:px-10">
        <Headline>¿Quién eres?</Headline>
        <p className="max-w-xl text-[20px] leading-snug text-bone">
          Tu nombre irá pegado a tu cursor. Al crear la sala tendrás un enlace para invitar al
          resto.
        </p>
        <ProfileForm
          submitLabel="Crear sala"
          busy={mutation.isPending || mutation.isSuccess}
          onSubmit={(p) => mutation.mutate(p)}
        />
      </main>
    </div>
  );
}
