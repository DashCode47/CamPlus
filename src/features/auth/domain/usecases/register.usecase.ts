import { UseCase } from '../../../../core/usecase/usecase';
import { Either } from '../../../../core/utils/either';
import { IAuthRepository, RegisterData, RegisterFailure, RegisterResult } from '../repositories/auth.repository';

export class RegisterUseCase implements UseCase<RegisterResult, RegisterData> {
  constructor(private repository: IAuthRepository) {}

  async execute(params: RegisterData): Promise<Either<RegisterFailure, RegisterResult>> {
    return this.repository.register(params);
  }
}
