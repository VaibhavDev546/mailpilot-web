import { createApiRepository } from './api';
import type { Repository } from './types';

/** All web data comes from the configured backend API. */
export const api: Repository = createApiRepository();
export type * from './types';
