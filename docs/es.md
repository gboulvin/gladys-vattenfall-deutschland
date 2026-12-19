# Vattenfall Deutschland

Tarifa eléctrica dinámica para Gladys Assistant: precios spot alemanes en directo convertidos en su precio con impuestos por kWh, cálculo del coste de su contrato de energía, disparadores y acciones de escena, y un widget de panel.

## Funcionamiento

Vattenfall no publica una API de precios abierta. La integración lee por tanto los precios spot day-ahead públicos del mercado alemán (mediante la [API de aWATTar](https://www.awattar.de/services/api) gratuita, sin cuenta ni clave, acceso en la nube) y añade los recargos fijos y el IVA de su contrato: `(precio spot + recargos) x (1 + IVA)`. Compruebe el resultado con su propio contrato de Vattenfall. El servicio solo cubre Alemania.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Vattenfall Deutschland** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor y añada el dispositivo **Vattenfall dynamic tariff** encontrado por la búsqueda.

## Configuración

- **Recargos (ct/kWh, sin IVA)**: margen del proveedor, peajes, tasas e impuestos por kWh, antes de IVA.
- **IVA (%)**: 19 % en Alemania.
- **Umbral de precio bajo (ct/kWh)**: precio con impuestos a partir del cual se activa el disparador de precio bajo.

El botón **Probar el proveedor de precios** comprueba que se pueden cargar los precios.

## Uso

El dispositivo tiene dos sensores, **Precio actual** y **Precio siguiente** (EUR/kWh, IVA incluido), actualizados cada 15 minutos y guardados en el historial.

### Contrato de energía

En los ajustes de energía de Gladys, cree un contrato desde la plantilla **Vattenfall tarifa dinámica** e introduzca sus recargos y el IVA. Gladys calcula entonces el coste de cada media hora de consumo con el precio spot de esa media hora y muestra el precio actual. Si faltan precios de un periodo, el cálculo se reintenta más tarde, nunca se cuenta como cero. Un precio spot negativo se limita a un coste cero.

## Escenas y paneles

- Disparador **Precio bajo alcanzado**: el precio con impuestos baja de su umbral. Variables: `price`, `threshold`, `until` (ct/kWh, fin del periodo bajo).
- Disparador **Nuevos precios disponibles**: se publicaron los precios del día siguiente (hacia las 13 h). Variables: `slots`, `min_price`, `max_price`.
- Acción **Actualizar los precios**: recarga los precios. Salidas: `prices_until`, `current_price`.
- Acción **Encontrar las horas más baratas**: campos `hours` (1 a 12) y `within_hours` (1 a 48). Salidas: `found`, `starts_at`, `ends_at`, `average_price`. Útil para arrancar el lavavajillas en el mejor momento.
- Widget **Tarifa dinámica**: precio actual, precio siguiente, mínimo y máximo de las próximas 24 horas, las 2 horas más baratas y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-vattenfall-deutschland/issues).
