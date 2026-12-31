import messages from "@messages/en.json";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { refresh, toast } = vi.hoisted(() => ({
  refresh: vi.fn(),
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/server/actions/profile", () => ({
  chooseCoverPictureAction: vi.fn(),
  removeProfilePictureAction: vi.fn(),
}));
vi.mock("react-easy-crop", () => ({
  default: ({
    onCropComplete,
  }: {
    onCropComplete: (area: unknown, pixels: unknown) => void;
  }) => (
    <button
      onClick={() =>
        onCropComplete(null, { height: 80, width: 80, x: 10, y: 20 })
      }
      type="button"
    >
      Crop
    </button>
  ),
}));

import { ProfilePictureDialog } from "@/components/organisms/ProfilePictureDialog/ProfilePictureDialog";

const drawImage = vi.fn();
const closePhoto = vi.fn();
const picture = new Blob(["jpeg"], { type: "image/jpeg" });

/**
 * Chooses a photo, crops it and saves it.
 *
 * @param response - Answer of the picture endpoint.
 * @returns The network stub.
 */
async function savePhoto(
  response: Response,
): Promise<ReturnType<typeof vi.fn>> {
  const request = vi.fn(async () => response);
  vi.stubGlobal("fetch", request);
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ProfilePictureDialog covers={[]} image={null} name="Alex" />
    </NextIntlClientProvider>,
  );
  fireEvent.click(
    screen.getByRole("button", { name: messages.profile.changePicture }),
  );
  fireEvent.change(
    screen.getByLabelText(messages.profile.uploadPhoto, { selector: "input" }),
    { target: { files: [new File(["photo"], "me.png")] } },
  );
  expect(
    screen.getByRole("button", { name: messages.profile.savePhoto }),
  ).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Crop" }));
  fireEvent.click(
    screen.getByRole("button", { name: messages.profile.savePhoto }),
  );
  await waitFor(() =>
    expect(
      toast.error.mock.calls.length + toast.success.mock.calls.length,
    ).toBe(1),
  );
  return request;
}

beforeEach(() => {
  vi.clearAllMocks();
  URL.createObjectURL = vi.fn(() => "blob:photo");
  URL.revokeObjectURL = vi.fn();
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(async () => ({ close: closePhoto })),
  );
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
    drawImage,
    fillRect: vi.fn(),
  })) as never;
  HTMLCanvasElement.prototype.toBlob = vi.fn((done: BlobCallback) =>
    done(picture),
  );
});

describe("ProfilePictureDialog", () => {
  it("uploads the chosen part of the photo as a small square", async () => {
    const request = await savePhoto(Response.json({}));

    expect(drawImage).toHaveBeenCalledWith(
      expect.anything(),
      ...[10, 20, 80, 80],
      ...[0, 0, 512, 512],
    );
    expect(request).toHaveBeenCalledWith(
      "/api/profile-picture",
      expect.objectContaining({ body: picture, method: "POST" }),
    );
    expect(toast.success).toHaveBeenCalledWith(messages.profile.pictureSaved);
    expect(refresh).toHaveBeenCalledOnce();
    expect(closePhoto).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:photo");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it.each([
    [
      Response.json(
        { error: messages.profile.pictureTooMany },
        { status: 429 },
      ),
      messages.profile.pictureTooMany,
    ],
    [new Response("oops", { status: 502 }), messages.profile.pictureFailed],
  ])(
    "keeps the photo and says why the upload failed",
    async (answer, reason) => {
      await savePhoto(answer);

      expect(toast.error).toHaveBeenCalledWith(reason);
      expect(refresh).not.toHaveBeenCalled();
      expect(
        screen.getByRole("button", { name: messages.profile.savePhoto }),
      ).toBeInTheDocument();
    },
  );

  it("sends nothing when the browser cannot read the photo", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => {
        throw new Error("unsupported");
      }),
    );

    const request = await savePhoto(Response.json({}));

    expect(toast.error).toHaveBeenCalledWith(
      messages.profile.pictureUnsupported,
    );
    expect(request).not.toHaveBeenCalled();
  });
});
