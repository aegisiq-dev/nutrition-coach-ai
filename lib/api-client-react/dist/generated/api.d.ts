import type { QueryKey, UseMutationOptions, UseMutationResult, UseQueryOptions, UseQueryResult } from "@tanstack/react-query";
import type { AnalyzeMealRequest, ApiError, AuthResponse, CityListResponse, CityProfile, CoachChatRequest, CoachChatResponse, CoachHistoryResponse, DailySummary, FoodItem, FoodListResponse, GetCoachHistoryParams, GetPopularFoodsParams, GetProgressParams, HealthStatus, ListFoodsParams, ListMealsParams, LogMealRequest, LogWeightRequest, LoginRequest, Meal, MealAnalysis, MealFeedbackRequest, MealFeedbackResponse, MealListResponse, MessageResponse, OnboardingRequest, ProgressResponse, RegisterRequest, UpdateMealRequest, UpdateProfileRequest, UserProfile, WeightEntry } from "./api.schemas";
import { customFetch } from "../custom-fetch";
import type { ErrorType, BodyType } from "../custom-fetch";
type AwaitedInput<T> = PromiseLike<T> | T;
type Awaited<O> = O extends AwaitedInput<infer T> ? T : never;
type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];
/**
 * @summary Health check
 */
export declare const getHealthCheckUrl: () => string;
export declare const healthCheck: (options?: RequestInit) => Promise<HealthStatus>;
export declare const getHealthCheckQueryKey: () => readonly ["/api/healthz"];
export declare const getHealthCheckQueryOptions: <TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData> & {
    queryKey: QueryKey;
};
export type HealthCheckQueryResult = NonNullable<Awaited<ReturnType<typeof healthCheck>>>;
export type HealthCheckQueryError = ErrorType<unknown>;
/**
 * @summary Health check
 */
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Register a new user
 */
export declare const getRegisterUrl: () => string;
export declare const register: (registerRequest: RegisterRequest, options?: RequestInit) => Promise<AuthResponse>;
export declare const getRegisterMutationOptions: <TError = ErrorType<ApiError>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof register>>, TError, {
        data: BodyType<RegisterRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof register>>, TError, {
    data: BodyType<RegisterRequest>;
}, TContext>;
export type RegisterMutationResult = NonNullable<Awaited<ReturnType<typeof register>>>;
export type RegisterMutationBody = BodyType<RegisterRequest>;
export type RegisterMutationError = ErrorType<ApiError>;
/**
 * @summary Register a new user
 */
export declare const useRegister: <TError = ErrorType<ApiError>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof register>>, TError, {
        data: BodyType<RegisterRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof register>>, TError, {
    data: BodyType<RegisterRequest>;
}, TContext>;
/**
 * @summary Login user
 */
export declare const getLoginUrl: () => string;
export declare const login: (loginRequest: LoginRequest, options?: RequestInit) => Promise<AuthResponse>;
export declare const getLoginMutationOptions: <TError = ErrorType<ApiError>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof login>>, TError, {
        data: BodyType<LoginRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof login>>, TError, {
    data: BodyType<LoginRequest>;
}, TContext>;
export type LoginMutationResult = NonNullable<Awaited<ReturnType<typeof login>>>;
export type LoginMutationBody = BodyType<LoginRequest>;
export type LoginMutationError = ErrorType<ApiError>;
/**
 * @summary Login user
 */
export declare const useLogin: <TError = ErrorType<ApiError>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof login>>, TError, {
        data: BodyType<LoginRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof login>>, TError, {
    data: BodyType<LoginRequest>;
}, TContext>;
/**
 * @summary Logout user
 */
export declare const getLogoutUrl: () => string;
export declare const logout: (options?: RequestInit) => Promise<MessageResponse>;
export declare const getLogoutMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
export type LogoutMutationResult = NonNullable<Awaited<ReturnType<typeof logout>>>;
export type LogoutMutationError = ErrorType<unknown>;
/**
 * @summary Logout user
 */
export declare const useLogout: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
/**
 * @summary Get current user profile
 */
export declare const getGetMeUrl: () => string;
export declare const getMe: (options?: RequestInit) => Promise<UserProfile>;
export declare const getGetMeQueryKey: () => readonly ["/api/v1/users/me"];
export declare const getGetMeQueryOptions: <TData = Awaited<ReturnType<typeof getMe>>, TError = ErrorType<ApiError>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetMeQueryResult = NonNullable<Awaited<ReturnType<typeof getMe>>>;
export type GetMeQueryError = ErrorType<ApiError>;
/**
 * @summary Get current user profile
 */
export declare function useGetMe<TData = Awaited<ReturnType<typeof getMe>>, TError = ErrorType<ApiError>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Update current user profile
 */
export declare const getUpdateMeUrl: () => string;
export declare const updateMe: (updateProfileRequest: UpdateProfileRequest, options?: RequestInit) => Promise<UserProfile>;
export declare const getUpdateMeMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMe>>, TError, {
        data: BodyType<UpdateProfileRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateMe>>, TError, {
    data: BodyType<UpdateProfileRequest>;
}, TContext>;
export type UpdateMeMutationResult = NonNullable<Awaited<ReturnType<typeof updateMe>>>;
export type UpdateMeMutationBody = BodyType<UpdateProfileRequest>;
export type UpdateMeMutationError = ErrorType<unknown>;
/**
 * @summary Update current user profile
 */
export declare const useUpdateMe: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMe>>, TError, {
        data: BodyType<UpdateProfileRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof updateMe>>, TError, {
    data: BodyType<UpdateProfileRequest>;
}, TContext>;
/**
 * @summary Complete user onboarding
 */
export declare const getCompleteOnboardingUrl: () => string;
export declare const completeOnboarding: (onboardingRequest: OnboardingRequest, options?: RequestInit) => Promise<UserProfile>;
export declare const getCompleteOnboardingMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof completeOnboarding>>, TError, {
        data: BodyType<OnboardingRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof completeOnboarding>>, TError, {
    data: BodyType<OnboardingRequest>;
}, TContext>;
export type CompleteOnboardingMutationResult = NonNullable<Awaited<ReturnType<typeof completeOnboarding>>>;
export type CompleteOnboardingMutationBody = BodyType<OnboardingRequest>;
export type CompleteOnboardingMutationError = ErrorType<unknown>;
/**
 * @summary Complete user onboarding
 */
export declare const useCompleteOnboarding: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof completeOnboarding>>, TError, {
        data: BodyType<OnboardingRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof completeOnboarding>>, TError, {
    data: BodyType<OnboardingRequest>;
}, TContext>;
/**
 * @summary List Pakistani foods
 */
export declare const getListFoodsUrl: (params?: ListFoodsParams) => string;
export declare const listFoods: (params?: ListFoodsParams, options?: RequestInit) => Promise<FoodListResponse>;
export declare const getListFoodsQueryKey: (params?: ListFoodsParams) => readonly ["/api/v1/foods", ...ListFoodsParams[]];
export declare const getListFoodsQueryOptions: <TData = Awaited<ReturnType<typeof listFoods>>, TError = ErrorType<unknown>>(params?: ListFoodsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listFoods>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listFoods>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListFoodsQueryResult = NonNullable<Awaited<ReturnType<typeof listFoods>>>;
export type ListFoodsQueryError = ErrorType<unknown>;
/**
 * @summary List Pakistani foods
 */
export declare function useListFoods<TData = Awaited<ReturnType<typeof listFoods>>, TError = ErrorType<unknown>>(params?: ListFoodsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listFoods>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Get food by ID
 */
export declare const getGetFoodByIdUrl: (foodId: string) => string;
export declare const getFoodById: (foodId: string, options?: RequestInit) => Promise<FoodItem>;
export declare const getGetFoodByIdQueryKey: (foodId: string) => readonly [`/api/v1/foods/${string}`];
export declare const getGetFoodByIdQueryOptions: <TData = Awaited<ReturnType<typeof getFoodById>>, TError = ErrorType<ApiError>>(foodId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getFoodById>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getFoodById>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetFoodByIdQueryResult = NonNullable<Awaited<ReturnType<typeof getFoodById>>>;
export type GetFoodByIdQueryError = ErrorType<ApiError>;
/**
 * @summary Get food by ID
 */
export declare function useGetFoodById<TData = Awaited<ReturnType<typeof getFoodById>>, TError = ErrorType<ApiError>>(foodId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getFoodById>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Get popular foods by city
 */
export declare const getGetPopularFoodsUrl: (params?: GetPopularFoodsParams) => string;
export declare const getPopularFoods: (params?: GetPopularFoodsParams, options?: RequestInit) => Promise<FoodListResponse>;
export declare const getGetPopularFoodsQueryKey: (params?: GetPopularFoodsParams) => readonly ["/api/v1/foods/popular", ...GetPopularFoodsParams[]];
export declare const getGetPopularFoodsQueryOptions: <TData = Awaited<ReturnType<typeof getPopularFoods>>, TError = ErrorType<unknown>>(params?: GetPopularFoodsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getPopularFoods>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getPopularFoods>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetPopularFoodsQueryResult = NonNullable<Awaited<ReturnType<typeof getPopularFoods>>>;
export type GetPopularFoodsQueryError = ErrorType<unknown>;
/**
 * @summary Get popular foods by city
 */
export declare function useGetPopularFoods<TData = Awaited<ReturnType<typeof getPopularFoods>>, TError = ErrorType<unknown>>(params?: GetPopularFoodsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getPopularFoods>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary List user meals
 */
export declare const getListMealsUrl: (params?: ListMealsParams) => string;
export declare const listMeals: (params?: ListMealsParams, options?: RequestInit) => Promise<MealListResponse>;
export declare const getListMealsQueryKey: (params?: ListMealsParams) => readonly ["/api/v1/meals", ...ListMealsParams[]];
export declare const getListMealsQueryOptions: <TData = Awaited<ReturnType<typeof listMeals>>, TError = ErrorType<unknown>>(params?: ListMealsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listMeals>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listMeals>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListMealsQueryResult = NonNullable<Awaited<ReturnType<typeof listMeals>>>;
export type ListMealsQueryError = ErrorType<unknown>;
/**
 * @summary List user meals
 */
export declare function useListMeals<TData = Awaited<ReturnType<typeof listMeals>>, TError = ErrorType<unknown>>(params?: ListMealsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listMeals>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Log a meal
 */
export declare const getLogMealUrl: () => string;
export declare const logMeal: (logMealRequest: LogMealRequest, options?: RequestInit) => Promise<Meal>;
export declare const getLogMealMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof logMeal>>, TError, {
        data: BodyType<LogMealRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof logMeal>>, TError, {
    data: BodyType<LogMealRequest>;
}, TContext>;
export type LogMealMutationResult = NonNullable<Awaited<ReturnType<typeof logMeal>>>;
export type LogMealMutationBody = BodyType<LogMealRequest>;
export type LogMealMutationError = ErrorType<unknown>;
/**
 * @summary Log a meal
 */
export declare const useLogMeal: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof logMeal>>, TError, {
        data: BodyType<LogMealRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof logMeal>>, TError, {
    data: BodyType<LogMealRequest>;
}, TContext>;
/**
 * @summary Get meal by ID
 */
export declare const getGetMealByIdUrl: (mealId: string) => string;
export declare const getMealById: (mealId: string, options?: RequestInit) => Promise<Meal>;
export declare const getGetMealByIdQueryKey: (mealId: string) => readonly [`/api/v1/meals/${string}`];
export declare const getGetMealByIdQueryOptions: <TData = Awaited<ReturnType<typeof getMealById>>, TError = ErrorType<ApiError>>(mealId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getMealById>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMealById>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetMealByIdQueryResult = NonNullable<Awaited<ReturnType<typeof getMealById>>>;
export type GetMealByIdQueryError = ErrorType<ApiError>;
/**
 * @summary Get meal by ID
 */
export declare function useGetMealById<TData = Awaited<ReturnType<typeof getMealById>>, TError = ErrorType<ApiError>>(mealId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getMealById>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Update a meal
 */
export declare const getUpdateMealUrl: (mealId: string) => string;
export declare const updateMeal: (mealId: string, updateMealRequest: UpdateMealRequest, options?: RequestInit) => Promise<Meal>;
export declare const getUpdateMealMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMeal>>, TError, {
        mealId: string;
        data: BodyType<UpdateMealRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateMeal>>, TError, {
    mealId: string;
    data: BodyType<UpdateMealRequest>;
}, TContext>;
export type UpdateMealMutationResult = NonNullable<Awaited<ReturnType<typeof updateMeal>>>;
export type UpdateMealMutationBody = BodyType<UpdateMealRequest>;
export type UpdateMealMutationError = ErrorType<unknown>;
/**
 * @summary Update a meal
 */
export declare const useUpdateMeal: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMeal>>, TError, {
        mealId: string;
        data: BodyType<UpdateMealRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof updateMeal>>, TError, {
    mealId: string;
    data: BodyType<UpdateMealRequest>;
}, TContext>;
/**
 * @summary Delete a meal
 */
export declare const getDeleteMealUrl: (mealId: string) => string;
export declare const deleteMeal: (mealId: string, options?: RequestInit) => Promise<MessageResponse>;
export declare const getDeleteMealMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteMeal>>, TError, {
        mealId: string;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteMeal>>, TError, {
    mealId: string;
}, TContext>;
export type DeleteMealMutationResult = NonNullable<Awaited<ReturnType<typeof deleteMeal>>>;
export type DeleteMealMutationError = ErrorType<unknown>;
/**
 * @summary Delete a meal
 */
export declare const useDeleteMeal: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteMeal>>, TError, {
        mealId: string;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof deleteMeal>>, TError, {
    mealId: string;
}, TContext>;
/**
 * @summary Analyze a meal text or description for nutrition info
 */
export declare const getAnalyzeMealUrl: () => string;
export declare const analyzeMeal: (analyzeMealRequest: AnalyzeMealRequest, options?: RequestInit) => Promise<MealAnalysis>;
export declare const getAnalyzeMealMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof analyzeMeal>>, TError, {
        data: BodyType<AnalyzeMealRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof analyzeMeal>>, TError, {
    data: BodyType<AnalyzeMealRequest>;
}, TContext>;
export type AnalyzeMealMutationResult = NonNullable<Awaited<ReturnType<typeof analyzeMeal>>>;
export type AnalyzeMealMutationBody = BodyType<AnalyzeMealRequest>;
export type AnalyzeMealMutationError = ErrorType<unknown>;
/**
 * @summary Analyze a meal text or description for nutrition info
 */
export declare const useAnalyzeMeal: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof analyzeMeal>>, TError, {
        data: BodyType<AnalyzeMealRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof analyzeMeal>>, TError, {
    data: BodyType<AnalyzeMealRequest>;
}, TContext>;
/**
 * @summary Get today's nutrition summary
 */
export declare const getGetTodaysSummaryUrl: () => string;
export declare const getTodaysSummary: (options?: RequestInit) => Promise<DailySummary>;
export declare const getGetTodaysSummaryQueryKey: () => readonly ["/api/v1/meals/today/summary"];
export declare const getGetTodaysSummaryQueryOptions: <TData = Awaited<ReturnType<typeof getTodaysSummary>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getTodaysSummary>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getTodaysSummary>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetTodaysSummaryQueryResult = NonNullable<Awaited<ReturnType<typeof getTodaysSummary>>>;
export type GetTodaysSummaryQueryError = ErrorType<unknown>;
/**
 * @summary Get today's nutrition summary
 */
export declare function useGetTodaysSummary<TData = Awaited<ReturnType<typeof getTodaysSummary>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getTodaysSummary>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Chat with the AI nutrition coach
 */
export declare const getChatWithCoachUrl: () => string;
export declare const chatWithCoach: (coachChatRequest: CoachChatRequest, options?: RequestInit) => Promise<CoachChatResponse>;
export declare const getChatWithCoachMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof chatWithCoach>>, TError, {
        data: BodyType<CoachChatRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof chatWithCoach>>, TError, {
    data: BodyType<CoachChatRequest>;
}, TContext>;
export type ChatWithCoachMutationResult = NonNullable<Awaited<ReturnType<typeof chatWithCoach>>>;
export type ChatWithCoachMutationBody = BodyType<CoachChatRequest>;
export type ChatWithCoachMutationError = ErrorType<unknown>;
/**
 * @summary Chat with the AI nutrition coach
 */
export declare const useChatWithCoach: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof chatWithCoach>>, TError, {
        data: BodyType<CoachChatRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof chatWithCoach>>, TError, {
    data: BodyType<CoachChatRequest>;
}, TContext>;
/**
 * @summary Get AI feedback on a specific meal
 */
export declare const getGetMealFeedbackUrl: () => string;
export declare const getMealFeedback: (mealFeedbackRequest: MealFeedbackRequest, options?: RequestInit) => Promise<MealFeedbackResponse>;
export declare const getGetMealFeedbackMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof getMealFeedback>>, TError, {
        data: BodyType<MealFeedbackRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof getMealFeedback>>, TError, {
    data: BodyType<MealFeedbackRequest>;
}, TContext>;
export type GetMealFeedbackMutationResult = NonNullable<Awaited<ReturnType<typeof getMealFeedback>>>;
export type GetMealFeedbackMutationBody = BodyType<MealFeedbackRequest>;
export type GetMealFeedbackMutationError = ErrorType<unknown>;
/**
 * @summary Get AI feedback on a specific meal
 */
export declare const useGetMealFeedback: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof getMealFeedback>>, TError, {
        data: BodyType<MealFeedbackRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof getMealFeedback>>, TError, {
    data: BodyType<MealFeedbackRequest>;
}, TContext>;
/**
 * @summary Get coach chat history
 */
export declare const getGetCoachHistoryUrl: (params?: GetCoachHistoryParams) => string;
export declare const getCoachHistory: (params?: GetCoachHistoryParams, options?: RequestInit) => Promise<CoachHistoryResponse>;
export declare const getGetCoachHistoryQueryKey: (params?: GetCoachHistoryParams) => readonly ["/api/v1/coach/history", ...GetCoachHistoryParams[]];
export declare const getGetCoachHistoryQueryOptions: <TData = Awaited<ReturnType<typeof getCoachHistory>>, TError = ErrorType<unknown>>(params?: GetCoachHistoryParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getCoachHistory>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getCoachHistory>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetCoachHistoryQueryResult = NonNullable<Awaited<ReturnType<typeof getCoachHistory>>>;
export type GetCoachHistoryQueryError = ErrorType<unknown>;
/**
 * @summary Get coach chat history
 */
export declare function useGetCoachHistory<TData = Awaited<ReturnType<typeof getCoachHistory>>, TError = ErrorType<unknown>>(params?: GetCoachHistoryParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getCoachHistory>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Get user progress overview
 */
export declare const getGetProgressUrl: (params?: GetProgressParams) => string;
export declare const getProgress: (params?: GetProgressParams, options?: RequestInit) => Promise<ProgressResponse>;
export declare const getGetProgressQueryKey: (params?: GetProgressParams) => readonly ["/api/v1/progress", ...GetProgressParams[]];
export declare const getGetProgressQueryOptions: <TData = Awaited<ReturnType<typeof getProgress>>, TError = ErrorType<unknown>>(params?: GetProgressParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getProgress>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getProgress>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetProgressQueryResult = NonNullable<Awaited<ReturnType<typeof getProgress>>>;
export type GetProgressQueryError = ErrorType<unknown>;
/**
 * @summary Get user progress overview
 */
export declare function useGetProgress<TData = Awaited<ReturnType<typeof getProgress>>, TError = ErrorType<unknown>>(params?: GetProgressParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getProgress>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Log user weight
 */
export declare const getLogWeightUrl: () => string;
export declare const logWeight: (logWeightRequest: LogWeightRequest, options?: RequestInit) => Promise<WeightEntry>;
export declare const getLogWeightMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof logWeight>>, TError, {
        data: BodyType<LogWeightRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof logWeight>>, TError, {
    data: BodyType<LogWeightRequest>;
}, TContext>;
export type LogWeightMutationResult = NonNullable<Awaited<ReturnType<typeof logWeight>>>;
export type LogWeightMutationBody = BodyType<LogWeightRequest>;
export type LogWeightMutationError = ErrorType<unknown>;
/**
 * @summary Log user weight
 */
export declare const useLogWeight: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof logWeight>>, TError, {
        data: BodyType<LogWeightRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof logWeight>>, TError, {
    data: BodyType<LogWeightRequest>;
}, TContext>;
/**
 * @summary List supported cities
 */
export declare const getListCitiesUrl: () => string;
export declare const listCities: (options?: RequestInit) => Promise<CityListResponse>;
export declare const getListCitiesQueryKey: () => readonly ["/api/v1/cities"];
export declare const getListCitiesQueryOptions: <TData = Awaited<ReturnType<typeof listCities>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listCities>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listCities>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListCitiesQueryResult = NonNullable<Awaited<ReturnType<typeof listCities>>>;
export type ListCitiesQueryError = ErrorType<unknown>;
/**
 * @summary List supported cities
 */
export declare function useListCities<TData = Awaited<ReturnType<typeof listCities>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listCities>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Get city profile
 */
export declare const getGetCityByIdUrl: (cityId: string) => string;
export declare const getCityById: (cityId: string, options?: RequestInit) => Promise<CityProfile>;
export declare const getGetCityByIdQueryKey: (cityId: string) => readonly [`/api/v1/cities/${string}`];
export declare const getGetCityByIdQueryOptions: <TData = Awaited<ReturnType<typeof getCityById>>, TError = ErrorType<unknown>>(cityId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getCityById>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getCityById>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetCityByIdQueryResult = NonNullable<Awaited<ReturnType<typeof getCityById>>>;
export type GetCityByIdQueryError = ErrorType<unknown>;
/**
 * @summary Get city profile
 */
export declare function useGetCityById<TData = Awaited<ReturnType<typeof getCityById>>, TError = ErrorType<unknown>>(cityId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getCityById>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export {};
//# sourceMappingURL=api.d.ts.map