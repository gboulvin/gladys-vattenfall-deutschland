# Vattenfall Deutschland

Dynamic electricity contract for Gladys Assistant: live German spot prices turned into your gross price per kWh, a cost calculation for your energy contract, scene triggers and actions, and a dashboard widget.

## How it works

Vattenfall publishes no open price API. The integration therefore reads the public day-ahead spot prices of the German market (via the free [aWATTar API](https://www.awattar.de/services/api), no account, no key, cloud access) and adds the fixed surcharges and VAT of your contract: `(spot price + surcharges) x (1 + VAT)`. Check the result against your own Vattenfall contract. The service covers Germany only.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Vattenfall Deutschland** and click **Install**.
3. Wait for the container to start, then add the **Vattenfall dynamic tariff** device found by the scan.

## Configuration

- **Surcharges (ct/kWh, net)**: supplier margin, grid fees, levies and taxes per kWh, before VAT.
- **VAT (%)**: 19 % in Germany.
- **Cheap price threshold (ct/kWh)**: the gross price at or under which the cheap price trigger fires.

The **Test the price provider** button checks that prices can be loaded.

## Usage

The device has two sensors, **Price now** and **Next price** (EUR/kWh, VAT included), updated every 15 minutes and kept in history.

### Energy contract

In the Gladys energy settings, create a contract from the template **Vattenfall dynamic tariff** and enter your surcharges and VAT. Gladys then computes the cost of every half hour of consumption with the spot price of that half hour and shows the current price. If prices are missing for a period, the cost is retried later, never counted as zero. A negative spot price is floored at a zero cost.

## Scenes and dashboards

- Trigger **Cheap price started**: the gross price falls under your threshold. Variables: `price`, `threshold`, `until` (ct/kWh, end of the cheap period).
- Trigger **New prices available**: tomorrow's prices were published (about 13:00). Variables: `slots`, `min_price`, `max_price`.
- Action **Refresh the prices**: reloads the prices. Outputs: `prices_until`, `current_price`.
- Action **Find the cheapest hours**: fields `hours` (1 to 12) and `within_hours` (1 to 48). Outputs: `found`, `starts_at`, `ends_at`, `average_price`. Handy to start a dishwasher at the best time.
- Widget **Dynamic tariff**: price now, next price, lowest and highest of the next 24 hours, cheapest 2 hours, and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-vattenfall-deutschland/issues).
