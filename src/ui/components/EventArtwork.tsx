import { memo } from 'react';

export const EVENT_ART_ASSETS = {
  event_fio_ariadne: './assets/events/event_fio_ariadne.jpg',
  event_asas_cera: './assets/events/event_asas_cera.jpg',
  event_circe_moly: './assets/events/event_circe_moly.jpg',
  event_mastro_sereias: './assets/events/event_mastro_sereias.jpg',
  event_gado_helios: './assets/events/event_gado_helios.jpg',
  event_jormungandr: './assets/events/event_jormungandr.jpg',
  event_fonte_mimir: './assets/events/event_fonte_mimir.jpg',
  event_oito_barris: './assets/events/event_oito_barris.jpg',
  event_espelho_aguas: './assets/events/event_espelho_aguas.jpg',
  event_andvaranaut: './assets/events/event_andvaranaut.jpg',
  event_fogueira_brynhild: './assets/events/event_fogueira_brynhild.jpg',
  event_tendoes_zeus: './assets/events/event_tendoes_zeus.jpg',
  event_monte_cassio: './assets/events/event_monte_cassio.jpg',
  event_key_threshold: './assets/events/event_key_threshold.jpg',
  event_key_archive: './assets/events/event_key_archive.jpg',
  event_key_mirror: './assets/events/event_key_mirror.jpg',
  event_mutation_glass: './assets/events/event_mutation_glass.jpg',
  event_mutation_vein: './assets/events/event_mutation_vein.jpg',
  event_mutation_avarice: './assets/events/event_mutation_avarice.jpg',
} as const;

interface EventArtworkProps {
  eventId: string;
}

/**
 * Painted 1:1 dark-fantasy narrative illustration rendered inside the left column
 * of EventScreen (`Slay the Spire` Event dialogue layout).
 */
export const EventArtwork = memo(function EventArtwork({ eventId }: EventArtworkProps) {
  const src =
    EVENT_ART_ASSETS[eventId as keyof typeof EVENT_ART_ASSETS] ??
    EVENT_ART_ASSETS.event_fio_ariadne;

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      decoding="async"
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        display: 'block',
      }}
    />
  );
});
