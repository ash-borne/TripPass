import { ArrayMaxSize, IsArray, IsInt, Min } from 'class-validator';

// Events a guest saved before logging in
export class MergeSavedEventsDto {
  @IsArray()
  @ArrayMaxSize(100)
  @IsInt({ each: true })
  @Min(1, { each: true })
  eventIds: number[];
}
