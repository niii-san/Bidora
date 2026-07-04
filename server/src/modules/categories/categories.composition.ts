import { pgdb, pgSchema } from "../../db";
import { CategoriesController } from "./categories.controller";
import { CategoriesRepository } from "./categories.repository";
import { CategoriesService } from "./categories.service";

const categoriesRepository = new CategoriesRepository(pgdb, pgSchema);
export const categoriesService = new CategoriesService(categoriesRepository);
export const categoriesController = new CategoriesController(
    categoriesService
);
