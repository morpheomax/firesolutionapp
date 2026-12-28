# Plan de mejoras por sistema

Una sesión por día y un sistema por sesión, para avanzar sin sobrecargar el sitio. Cada sesión termina igual: compilación, capturas de los pasos clave, revisión de que nadie atraviese muros, carga sin `?debug`, revisión de marcas, documentación al día y un zip listo para subir. El commit se hace solo cuando el usuario lo pide.

## Qué se revisa en cada sistema

1. **Fidelidad técnica:** componentes, orden de instalación y trazado de cañerías contra la edición NFPA vigente y los manuales de diseño (de uso interno, sin citar marcas).
2. **Modelos:** las piezas que todavía se ven simples (formas básicas, sin pernos, sin placas) se rehacen al nivel de la válvula de diluvio o del rociador.
3. **Materiales PBR:** pintura, galvanizado, bronce, acero inoxidable y hormigón con mapas de rugosidad y normales livianos.
4. **Luz y color:** brillo (bloom) solo en modo HQ para llamas, balizas, estrobos y letreros de salida; corrección de color por escena (interior, exterior, noche).
5. **Personas:** poses de agarre (válvulas, mangueras, extintor); bomberos con equipo estructural donde corresponda.
6. **Cámaras y textos:** que cada paso muestre lo que dice, sin muros delante; textos revisados.
7. **Rendimiento:** medir en un celular real; instanciar lo repetido; cargar después lo que no se ve al inicio.

## Calendario propuesto

| Día | Sistema | Foco principal |
|---|---|---|
| 1 | Base común | Bloom solo en HQ, corrección de color, biblioteca de materiales PBR compartida. Afecta a todos los simuladores. |
| 2 | Bombas contra incendio (NFPA 20) | Bomba, motor diésel y controladores con más detalle; sala de bombas; poses del operador. |
| 3 | Rociadores húmedos (NFPA 13) | Revisión del montante y la red; materiales; bomberos con equipo. |
| 4 | Acción previa (NFPA 13) | Panel de liberación y válvula; sala de servidores. |
| 5 | Rociadores secos (NFPA 13) | Válvula seca y acelerador; bodega y andén. |
| 6 | Diluvio (NFPA 15) | Transformador (radiadores, conservador, aisladores), boquillas, chorros sobre las superficies. |
| 7 | Montantes y mangueras (NFPA 14) | Escalera y gabinetes; tendido de mangueras con agarre real. |
| 8 | Detección y alarma (NFPA 72) | Dispositivos y panel; recorridos de evacuación. |
| 9 | FK-5-1-12 (NFPA 2001) | Cilindros, válvulas selectoras, boquillas, sala. |
| 10 | HFC-227ea (NFPA 2001) | Igual que FK-5-1-12, con sus diferencias. |
| 11 | Gases inertes (NFPA 2001) | Banco de alta presión, selectoras, reguladores. |
| 12 | CO₂ (NFPA 12) | Sala eléctrica, bloqueo y odorizador, selectoras. |
| 13 | Agua nebulizada (NFPA 750) | Turbina y unidad de bombeo. |
| 14 | Cocinas comerciales (NFPA 17A / 96) | Campana, boquillas, eslabones fusibles, cocinero con agarre. |
| 15 | Espuma (NFPA 11) | Estanque, cámaras de espuma, monitores; brigada con equipo. |
| 16 | Extintores (NFPA 10) | Agarre real de la boquilla; descarga con sonido propio. |

El orden se puede cambiar: si un sistema se va a mostrar pronto a un cliente, pasa adelante.

## Técnicas que se aplican y cuáles no

- **Se aplican:** instanciado (ya en uso, se amplía), luz direccional con sombras (ya en uso), personas con esqueleto y animación (ya en uso, faltan poses de agarre), texturas PBR, brillo en modo HQ y corrección de color.
- **Solo en versión liviana:** reflejos planos (pisos mojados o de resina, con un mapa de entorno en vez de un segundo render) y luz volumétrica (conos falsos con un material transparente, sin cálculo volumétrico real).
- **No se aplican:** técnicas que dupliquen el costo de cada cuadro, porque el sitio debe andar en celulares.
