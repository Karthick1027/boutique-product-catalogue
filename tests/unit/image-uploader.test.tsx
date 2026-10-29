import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ImageUploader } from "@/components/admin/image-uploader";
import { imageLibrary, isLibraryImage } from "@/content/image-library";

/** Without Firebase Storage (the free Spark plan), admins pick bundled site images instead of uploading. */
const env = vi.hoisted(() => ({ storage: false }));
vi.mock("@/lib/firebase/env", () => ({
  get isStorageEnabled() {
    return env.storage;
  },
}));

const firstImage = imageLibrary[0]!;

describe("ImageUploader", () => {
  it("explains that uploads are off and offers the site images instead", async () => {
    env.storage = false;
    const onChange = vi.fn();
    render(<ImageUploader folder="products" entityId="p1" value={[]} onChange={onChange} label="Photos" />);

    expect(screen.getByText(/Photo uploads are turned off/)).toBeInTheDocument();
    expect(screen.queryByText("Upload image")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Choose from site images" }));
    await userEvent.click(screen.getByRole("button", { name: `Use site image: ${firstImage.label}` }));
    expect(onChange).toHaveBeenCalledWith([firstImage.src]);
  });

  it("keeps uploads available when Storage is set up", () => {
    env.storage = true;
    render(<ImageUploader folder="products" entityId="p1" value={[]} onChange={vi.fn()} label="Photos" />);
    expect(screen.getByText("Upload image")).toBeInTheDocument();
    expect(screen.queryByText(/Photo uploads are turned off/)).not.toBeInTheDocument();
  });

  it("doesn't offer more images than allowed", () => {
    env.storage = false;
    render(<ImageUploader folder="branding" entityId="logo" value={[firstImage.src]} onChange={vi.fn()} max={1} label="Logo" />);
    expect(screen.queryByRole("button", { name: "Choose from site images" })).not.toBeInTheDocument();
  });
});

describe("image library", () => {
  it("only matches listed files", () => {
    expect(isLibraryImage(firstImage.src)).toBe(true);
    expect(isLibraryImage("/images/unknown.png")).toBe(false);
    expect(isLibraryImage(`https://evil.example${firstImage.src}`)).toBe(false);
  });
});
