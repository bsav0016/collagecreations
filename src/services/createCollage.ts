import { NewCollageDTO } from "../dtos/collageDTO/newCollageDTO";
import NetworkRequest from "../lib/networkClient";
import { retryWhenBusy } from "../lib/requestRefused";
import { AUTHORIZATION_HEADER, CUSTOMER_AUTHORIZATION_HEADER, POST, GET } from "../lib/networkRequestConstants";
import { CollageCreationType } from "../pages/Customer/collageCreationPage/enums/collageCreationType";
import { OutputSize } from "../pages/Customer/collageCreationPage/enums/OutputSize";
import { SmallImageSize } from "../pages/Customer/collageCreationPage/enums/SmallImageSize";
import { NewCollageResponseDTO } from "../dtos/collageDTO/newCollageResponseDTO";
import type { Schema } from "../api/types";

const POLL_INTERVAL_MS = 3000; // Poll every 3 seconds
const MAX_POLL_ATTEMPTS = 120; // Max 6 minutes of polling

type TaskResultPendingResponse = Schema<"TaskPending">;
type TaskResultDoneResponse = Schema<"TaskDone">;
export async function pollTaskResult(
    taskId: string,
    userToken: string | null,
    onProgress?: (percent: number) => void,
    customerToken?: string | null,
): Promise<TaskResultDoneResponse> {
    const headers = userToken
        ? { ...AUTHORIZATION_HEADER(userToken) }
        : customerToken ? { ...CUSTOMER_AUTHORIZATION_HEADER(customerToken) } : {};

    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
        const response = await NetworkRequest<TaskResultPendingResponse | TaskResultDoneResponse>({
            urlExtension: `api/task-result/${taskId}/`,
            method: GET,
            headers: headers,
        });

        if (response.status === 201) {
            // Task completed successfully
            return response.data as TaskResultDoneResponse;
        } else if (response.status === 202) {
            // Task still pending; report real build progress if the backend has started
            // reporting it, then wait and retry
            const percent = (response.data as TaskResultPendingResponse).percent;
            if (onProgress && typeof percent === "number") {
                onProgress(percent);
            }
            await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS));
        } else {
            // Unexpected status
            throw new Error('Unexpected response from task status endpoint');
        }
    }

    throw new Error('Collage creation timed out. Please try again.');
}

export async function createCollage (
    userToken: string | null,
    isMobile: boolean,
    type: CollageCreationType,
    outputSize: OutputSize,
    smallImageSize: SmallImageSize,
    smallImages: any[],
    mainImage?: any,
    lightDarkArray?: boolean[][],
    color?: boolean | null,
    onProgress?: (percent: number) => void,
    customerToken?: string | null,
    onBusy?: (seconds: number) => void,
) {
    const collageDTO = NewCollageDTO.fromVariables(
        isMobile,
        type,
        outputSize,
        smallImageSize,
        smallImages,
        mainImage,
        lightDarkArray,
        color
    )

    const formData = await collageDTO.toFormData();

    // A signed-in customer is sent as one (staff keep their own token) so they get the higher request limit.
    const headers = userToken
        ? { ...AUTHORIZATION_HEADER(userToken) }
        : customerToken ? { ...CUSTOMER_AUTHORIZATION_HEADER(customerToken) } : {};

    // When the server says it is busy (too many builds waiting for the worker), wait as long as it asks and try again.
    const response = await retryWhenBusy(
        () => NetworkRequest<Schema<"CreateCollageResponse">>({
            urlExtension: 'api/collage/',
            headers: headers,
            method: POST,
            body: formData
        }),
        { onWait: (seconds) => onBusy?.(seconds) },
    );

    if (response.status !== 202) {
        throw new Error('Unexpected response when starting collage creation');
    }

    const taskId = response.data.task_id;
    const resultData = await pollTaskResult(taskId, userToken, onProgress, customerToken);
    onProgress?.(100);

    const collageData = NewCollageResponseDTO.fromResponse(resultData);
    return collageData;
}