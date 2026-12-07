"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  CircleUserRound,
} from "lucide-react";

import {
  getUserAvatar,
} from "../../lib/auth";

import {
  useAuth,
} from "../../contexts/AuthContext";


interface UserAvatarProps {
  size?: number;
  className?: string;
}


interface AvatarImage {
  key: string;
  url: string;
}


export default function UserAvatar({
  size = 40,
  className = "",
}: UserAvatarProps) {

  const {
    user,
    token,
  } = useAuth();

  const [image, setImage] =
    useState<AvatarImage | null>(null);

  const publicId = user?.public_id;
  const avatarPath = user?.avatar_path;

  const imageKey =
    publicId && avatarPath
      ? `${publicId}:${avatarPath}`
      : null;


  // アイコン画像の取得
  useEffect(() => {

    if (
      !publicId ||
      !avatarPath ||
      !token ||
      !imageKey
    ) {
      return;
    }

    const controller =
      new AbortController();

    let objectUrl: string | null = null;

    async function loadAvatar() {

      try {

        const blob =
          await getUserAvatar(
            publicId!,
            token!,
            controller.signal
          );

        if (controller.signal.aborted) {
          return;
        }

        objectUrl =
          URL.createObjectURL(blob);

        setImage({
          key: imageKey!,
          url: objectUrl,
        });

      } catch {

        if (!controller.signal.aborted) {
          setImage(null);
        }
      }
    }

    void loadAvatar();

    return () => {

      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };

  }, [
    publicId,
    avatarPath,
    token,
    imageKey,
  ]);


  const imageUrl =
    imageKey &&
    image?.key === imageKey
      ? image.url
      : null;


  return (
    <span
      className={`user-avatar ${className}`}
      style={{
        width: size,
        height: size,
      }}
    >

      {imageUrl ? (

        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt="プロフィール画像"
          draggable={false}
          onError={() => setImage(null)}
        />

      ) : (

        <CircleUserRound
          size={size}
          strokeWidth={1.4}
          aria-hidden="true"
        />

      )}

    </span>
  );
}