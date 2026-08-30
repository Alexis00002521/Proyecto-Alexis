import { InMemoryUserRepository } from "./infrastructure/persistence/InMemoryUserRepository";
import { CreateUser } from "./application/use-cases/CreateUser";

async function main() {
  const userRepository = new InMemoryUserRepository();
  const createUser = new CreateUser(userRepository);

  const user = await createUser.execute({
    id: "1",
    name: "Alexis",
    email: "alexis@example.com",
  });

  const allUsers = await userRepository.findAll();

  console.log("Usuario creado (dominio):", user);
  console.log("Todos los usuarios (infraestructura in-memory):", allUsers);
}

main().catch((error) => {
  console.error("Error en la aplicación:", error);
  process.exit(1);
});

