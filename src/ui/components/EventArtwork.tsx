export const EVENT_ART_ASSETS = {
  event_fio_ariadne: './assets/events/event_fio_ariadne.svg',
  event_circe_moly: './assets/events/event_circe_moly.svg',
  event_jormungandr: './assets/events/event_jormungandr.svg',
  event_oito_barris: './assets/events/event_oito_barris.svg',
  event_andvaranaut: './assets/events/event_andvaranaut.svg',
  event_tendoes_zeus: './assets/events/event_tendoes_zeus.svg',
} as const;

interface EventArtworkProps {
  eventId: string;
}

/**
 * Painted 1:1 dark-fantasy narrative illustration rendered inside the left column
 * of EventScreen (`Slay the Spire` Event dialogue layout).
 */
export function EventArtwork({ eventId }: EventArtworkProps) {
  const src =
    EVENT_ART_ASSETS[eventId as keyof typeof EVENT_ART_ASSETS] ??
    EVENT_ART_ASSETS.event_fio_ariadne;

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        display: 'block',
      }}
    />
  );
}
