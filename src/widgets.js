// -----------------------------------------------------------------------------
// Dashboard widget (manifest `widgets`): the live price, what comes next, the
// day's range and the cheapest two hours, with a button to reload the prices.
// The content is declarative: the core renders it with its own theme.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { tariff } from './devices/tariff.js';
import { service as defaultService } from './service.js';
import { formatCents } from './tariff.js';

const logger = createLogger({ name: 'widgets' });

export const TARIFF_STATUS_WIDGET = 'tariff_status';
const ACTIONS = { REFRESH: 'refresh' };
const DAY_MS = 86_400_000;

const text = (en, fr, de, es) => ({ en, fr, de, es });
const UNKNOWN = text('Unknown', 'Inconnu', 'Unbekannt', 'Desconocido');

function timeLabel(ms, language) {
  return new Date(ms).toLocaleTimeString(language || 'en', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Berlin',
  });
}

export const WIDGETS = {
  [TARIFF_STATUS_WIDGET]: {
    async get(gladys, { config, language, service = defaultService, now = Date.now() }) {
      logger.debug(`onWidgetGet <- ${TARIFF_STATUS_WIDGET}`);
      const { next, nextChange } = service.snapshot(config, now);
      const today = service.range(config, now, now + DAY_MS);
      const window = service.cheapestWindow(config, 2, 24, now);
      const price = (value) => (value === null ? UNKNOWN : formatCents(value));
      return {
        // Prices change every 15 minutes.
        ttl_seconds: 300,
        components: [
          // Live tile bound to the device feature: follows the published states.
          {
            type: 'value',
            label: text('Price now', 'Prix actuel', 'Aktueller Preis', 'Precio actual'),
            icon: 'zap',
            device_feature: tariff.priceNowFeatureId(gladys),
          },
          {
            type: 'status',
            items: [
              {
                label: text(
                  `Next price (${timeLabel(nextChange, language)})`,
                  `Prix suivant (${timeLabel(nextChange, language)})`,
                  `Nächster Preis (${timeLabel(nextChange, language)})`,
                  `Precio siguiente (${timeLabel(nextChange, language)})`,
                ),
                icon: 'clock',
                value: price(next),
                color: WIDGET_COLORS.NEUTRAL,
              },
              {
                label: text(
                  'Next 24 h: lowest',
                  'Prochaines 24 h : minimum',
                  'Nächste 24 h: niedrigster',
                  'Próximas 24 h: mínimo',
                ),
                icon: 'trending-down',
                value: today ? formatCents(today.min) : UNKNOWN,
                color: WIDGET_COLORS.SUCCESS,
              },
              {
                label: text(
                  'Next 24 h: highest',
                  'Prochaines 24 h : maximum',
                  'Nächste 24 h: höchster',
                  'Próximas 24 h: máximo',
                ),
                icon: 'trending-up',
                value: today ? formatCents(today.max) : UNKNOWN,
                color: WIDGET_COLORS.WARNING,
              },
              {
                label: text(
                  'Cheapest 2 hours',
                  'Les 2 heures les moins chères',
                  'Günstigste 2 Stunden',
                  'Las 2 horas más baratas',
                ),
                icon: 'calendar',
                value: window
                  ? `${timeLabel(window.start, language)} - ${timeLabel(window.end, language)}`
                  : UNKNOWN,
                color: WIDGET_COLORS.INFO,
              },
            ],
          },
          // `params` are declared here and sent back as-is.
          {
            type: 'button',
            label: text(
              'Refresh prices',
              'Actualiser les prix',
              'Preise aktualisieren',
              'Actualizar precios',
            ),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config, service = defaultService }) {
      logger.info(`onWidgetAction <- ${TARIFF_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await service.sync(gladys, config, { force: true });
        return text(
          'Prices refreshed.',
          'Prix actualisés.',
          'Preise aktualisiert.',
          'Precios actualizados.',
        );
      }
      // Throwing acks the action as failed: the message reaches the user.
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
