import { User } from "../../domain/entities/User";
import { UserRepository } from "../../domain/repositories/UserRepository";

export interface CreateUserRequest {
  id: string;
  name: string;
  email: string;
}

export class CreateUser {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(request: CreateUserRequest): Promise<User> {
    const user = User.create({
      id: request.id,
      name: request.name,
      email: request.email,
    });

    await this.userRepository.save(user);

    return user;
  }
}

