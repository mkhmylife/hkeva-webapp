'use client';

import Card from "@/components/card";
import ImageUploading, {ImageListType} from 'react-images-uploading';
import {Images} from "lucide-react";
import {useTranslations} from "next-intl";

type Props = {
  value: ImageListType;
  onChange: (images: ImageListType) => void;
  showTitle?: boolean;
}

export default function ProofPhotoUploader(props: Props) {

  const t = useTranslations();

  return (
    <Card className="p-4">
      {props.showTitle !== false ? (
        <div className="font-semibold text-center mb-3">{t('EnrollmentLeaveApplication.upload-proof')}</div>
      ) : null}
      <ImageUploading
        value={props.value}
        onChange={props.onChange}
        maxNumber={2}
        dataURLKey="dataUrl"
        maxFileSize={2097152 * 5} //10mb
        onError={error => error ? alert(error.maxNumber ? '你最多可上傳2張10mb以內的相片' : error.maxFileSize ? '每張相片最大只可10mb' : '未知錯誤') : null}
      >
        {({
            imageList,
            onImageUpload,
            onImageRemove,
            isDragging,
            dragProps,
          }) => (
          <div className="">
            {imageList.length == 0 ? (
              <div
                style={isDragging ? {color: 'red'} : undefined}
                onClick={onImageUpload}
                {...dragProps}
                className="cursor-pointer flex justify-center items-center flex-col gap-5 text-xs text-center py-5 w-full bg-background block rounded-xl placeholder:text-gray-400 focus:ring-0"
              >
                <Images className="text-primary size-12" />
                <div className="px-4 w-full">
                  <a
                    className="bg-primary text-white font-medium block rounded-xl text-[16px] py-2.5">{t('EnrollmentLeaveApplication.upload')}</a>
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-2">
              {imageList.map((image, index) => (
                <div key={index} className="relative">
                  <img
                    src={image['dataUrl']}
                    alt="" className="w-full rounded-md overflow-hidden object-cover"/>
                  <a
                    className="cursor-pointer absolute bottom-2 right-2 bg-white rounded-md px-1 py-0.5 text-right text-red-500 text-xs"
                    onClick={() => onImageRemove(index)}>
                    {t('EnrollmentLeaveApplication.remove')}
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </ImageUploading>
    </Card>
  );
}
