import { IsInt, Max, Min } from 'class-validator';
import { MAX_TICKETS_PER_ORDER } from '../../common/pricing';

export class CreateOrderDto {
  @IsInt()
  @Min(1)
  ticketTypeId: number;

  @IsInt()
  @Min(1)
  @Max(MAX_TICKETS_PER_ORDER)
  quantity: number;
}
