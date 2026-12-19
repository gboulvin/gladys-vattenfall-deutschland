// -----------------------------------------------------------------------------
// Manifest `actions`: buttons of the Configuration screen. The resolved
// multi-language message is shown under the button, a thrown error too.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { service as defaultService } from './service.js';
import { formatCents } from './tariff.js';

const logger = createLogger({ name: 'actions' });

export const ACTIONS = {
  async test_provider(gladys, { config, service = defaultService, now = Date.now() }) {
    logger.info('Action test_provider -> live request to the spot price provider');
    const { end } = await service.sync(gladys, config, { force: true });
    const { current } = service.snapshot(config, now);
    const price = current === null ? '-' : formatCents(current);
    const until = end > 0 ? new Date(end).toISOString().slice(0, 16).replace('T', ' ') : '-';
    return {
      en: `Provider OK: ${price} now, prices known until ${until} UTC.`,
      fr: `Fournisseur OK : ${price} actuellement, prix connus jusqu'à ${until} UTC.`,
      de: `Anbieter OK: aktuell ${price}, Preise bekannt bis ${until} UTC.`,
      es: `Proveedor OK: ${price} ahora, precios conocidos hasta ${until} UTC.`,
    };
  },
};
