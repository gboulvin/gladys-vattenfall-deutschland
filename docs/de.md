# Vattenfall Deutschland

Dynamischer Stromtarif für Gladys Assistant: aktuelle deutsche Spotpreise, umgerechnet in Ihren Bruttopreis pro kWh, Kostenberechnung für Ihren Energievertrag, Szenen-Auslöser und -Aktionen sowie ein Dashboard-Widget.

## Funktionsweise

Vattenfall veröffentlicht keine offene Preis-API. Die Integration liest deshalb die öffentlichen Day-Ahead-Spotpreise des deutschen Marktes (über die kostenlose [aWATTar-API](https://www.awattar.de/services/api), ohne Konto und Schlüssel, Cloud-Zugriff) und addiert die festen Aufschläge und die Mehrwertsteuer Ihres Vertrags: `(Spotpreis + Aufschläge) x (1 + MwSt.)`. Prüfen Sie das Ergebnis mit Ihrem eigenen Vattenfall-Vertrag. Der Dienst gilt nur für Deutschland.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Vattenfall Deutschland** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist, und fügen Sie dann das bei der Suche gefundene Gerät **Vattenfall dynamic tariff** hinzu.

## Konfiguration

- **Aufschläge (ct/kWh, netto)**: Marge des Anbieters, Netzentgelte, Umlagen und Steuern pro kWh, vor MwSt.
- **Mehrwertsteuer (%)**: 19 % in Deutschland.
- **Schwelle für günstigen Preis (ct/kWh)**: Bruttopreis, bei dem der Auslöser für günstige Preise feuert.

Die Schaltfläche **Preisanbieter testen** prüft, ob Preise geladen werden können.

## Verwendung

Das Gerät hat zwei Sensoren, **Preis jetzt** und **Nächster Preis** (EUR/kWh, inkl. MwSt.), alle 15 Minuten aktualisiert und im Verlauf gespeichert.

### Energievertrag

Erstellen Sie in den Energie-Einstellungen von Gladys einen Vertrag aus der Vorlage **Vattenfall dynamischer Stromtarif** und geben Sie Ihre Aufschläge und die MwSt. ein. Gladys berechnet dann die Kosten jeder halben Stunde Verbrauch mit dem Spotpreis dieser halben Stunde und zeigt den aktuellen Preis an. Fehlen Preise für einen Zeitraum, wird die Berechnung später wiederholt, nie mit null angesetzt. Ein negativer Spotpreis ergibt höchstens Kosten von null.

## Szenen und Dashboards

- Auslöser **Günstiger Preis erreicht**: Der Bruttopreis fällt unter Ihre Schwelle. Variablen: `price`, `threshold`, `until` (ct/kWh, Ende der günstigen Phase).
- Auslöser **Neue Preise verfügbar**: Die Preise des nächsten Tages wurden veröffentlicht (gegen 13 Uhr). Variablen: `slots`, `min_price`, `max_price`.
- Aktion **Preise aktualisieren**: lädt die Preise neu. Ausgaben: `prices_until`, `current_price`.
- Aktion **Günstigste Stunden finden**: Felder `hours` (1 bis 12) und `within_hours` (1 bis 48). Ausgaben: `found`, `starts_at`, `ends_at`, `average_price`. Praktisch, um die Spülmaschine zur besten Zeit zu starten.
- Widget **Dynamischer Tarif**: aktueller Preis, nächster Preis, niedrigster und höchster Preis der nächsten 24 Stunden, günstigste 2 Stunden und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-vattenfall-deutschland/issues).
