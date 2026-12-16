# Same Thing Different Word

Quiero crear um juego web que se llama ¡Pero qué dices! 

La idea del juego es descubrir como diferentes idiomas llaman a un mismo objeto, más especificamente países hispanohablantes, España, Brasil y Portugal.

1. El usuario entra al website y el homepage sigue el estilo del .md descargado aquí, con el titulo del juego. Hay una opción para empezar el juego y luego te vas a una página donde pones tu nombre, y obtienes un link de compartir con otros usuarios que van ha participar del juego. Los participantes entran directo a la sala creada por el primero usuario (host), y pueden poner su nombre ahí. Cuando estén listos, dan al botón de listo. El host ve poco a poco el cursor de quien se adjunte. 

2. Cuando estén todos, el host pulsa al botón siguiente y todos los participantes están ahí con su nombre en el cursor, y todos ven el nombre en su cursor. He puesto el código anexado.

En esta sala, hay algunas categorías de cosas para nombrar (dulces, comidas saladas, ropas, objetos de papelaria, o pone ahí categorías donde más se encuentren diferencias entre los nombres en los idiomas). Los participantes van pulsando a las categorías que elijan y tienen que estar de acuerdo en cual categoria quieren jugar. Cuando todos pulsen a la categoria, el juego empieza. Encuanto no todos decidan, el nombre del que haya votado desaparece del cursor y su nombre de fija bajo la categoría esperando a los otros.

3. Empezando el juego, tenemos 10 turnos. Cada turno aparece una foto de una cosa a nombrar. Cada usuario escribe como lo llama y pulsa al botón para confirmar. Se espera a que todos escriban y pulsen a confirmar. La respuesta no se ve hasta que llegue el final del juego y todos los turnos hayan pasado.

4. Cuando se acaben los turnos, hay una pantalla de espera muy rapidita que dice para que preparen para votar en el mejor o mas gracioso nombre que hayan escrito. La primera imagen del primer turno aparece, y poco a poco el nombre del usuario junto a su respuesta aparece, uno a uno. Todos pueden votar al mejor nombre y el host pulsa el boton para el siguiente turno.

5. Cuando se terminen los votos a cada foto, vemos un ranking de un monton de cosas: A quien le costó más escribir el nombre, el usuario que más recibió votos por sus respuestas, etc. Tu lo puedes inventar. En esta pantalla los usuarios pueden salir de la partida a cualquier momento. Vuelven a la sala de las categorías.

Pongo aqui referencia visual que quiero que sigas: https://www.awwwards.com/sites/design-quiz

Antes que te pongas ha trabajar, verifica mi prompt y si crees que algo te falta o quieres confirmar cosas, preguntamelo y te respondo. Luego puedes empezar ha hacerlo

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://same-thing-different-word.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/49f75ae4-f0de-4ce8-87cd-212b22dd19bf).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
