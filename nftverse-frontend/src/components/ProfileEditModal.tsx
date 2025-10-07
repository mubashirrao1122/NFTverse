'use client';

import React, { useState } from 'react';
import { Dialog } from '@headlessui/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { XMarkIcon, PhotoIcon, CloudArrowUpIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import axios from 'axios';

const profileSchema = z.object({
  username: z.string().min(1, 'Username is required').max(50, 'Username too long'),
  bio: z.string().max(500, 'Bio too long').optional(),
  website: z.string().url('Invalid URL').optional().or(z.literal('')),
  twitter: z.string().max(50, 'Twitter handle too long').optional(),
  discord: z.string().max(50, 'Discord tag too long').optional(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

interface ProfileEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: {
    username?: string;
    bio?: string;
    avatar?: string;
    website?: string;
    twitter?: string;
    discord?: string;
  };
  onSave: (data: ProfileFormData & { avatar?: string }) => void;
}

export default function ProfileEditModal({ isOpen, onClose, profile, onSave }: ProfileEditModalProps) {
  const [avatar, setAvatar] = useState<string | null>(profile.avatar || null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: profile.username || '',
      bio: profile.bio || '',
      website: profile.website || '',
      twitter: profile.twitter || '',
      discord: profile.discord || '',
    },
  });

  // Handle avatar file selection
  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setAvatarFile(file);

    // Create preview URL
    const reader = new FileReader();
    reader.onload = (e) => {
      setAvatar(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Upload avatar to Arweave
  const uploadToArweave = async (file: File): Promise<string> => {
    setUploadingAvatar(true);
    try {
      // Mock Arweave upload - replace with actual Arweave upload
      // In a real implementation, you would:
      // 1. Use Arweave SDK to upload the file
      // 2. Return the Arweave URL (ar://<transaction-id>)
      
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('file', file);
      
      // Mock API call to upload service
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate upload time
      
      // Mock Arweave URL
      const mockArweaveUrl = `ar://${Math.random().toString(36).substr(2, 43)}`;
      
      // In reality, you would do something like:
      // const response = await axios.post('/api/upload/arweave', formData, {
      //   headers: { 'Content-Type': 'multipart/form-data' }
      // });
      // return response.data.url;
      
      toast.success('Avatar uploaded to Arweave!');
      return mockArweaveUrl;
      
    } catch (error) {
      console.error('Error uploading to Arweave:', error);
      toast.error('Failed to upload avatar');
      throw error;
    } finally {
      setUploadingAvatar(false);
    }
  };

  const onSubmit = async (data: ProfileFormData) => {
    setIsSubmitting(true);
    try {
      let avatarUrl = avatar;

      // Upload avatar to Arweave if a new file was selected
      if (avatarFile) {
        avatarUrl = await uploadToArweave(avatarFile);
      }

      // Save profile to backend
      const profileData = {
        ...data,
        avatar: avatarUrl,
      };

      // Mock API call - replace with actual endpoint
      // await axios.put('/api/users/profile', profileData, {
      //   headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
      // });
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast.success('Profile updated successfully!');
      onSave(profileData);
      onClose();
      
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error('Failed to save profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting && !uploadingAvatar) {
      reset();
      setAvatar(profile.avatar || null);
      setAvatarFile(null);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onClose={handleClose} className="relative z-50">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-50" aria-hidden="true" />

      {/* Modal */}
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel className="w-full max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <Dialog.Title className="text-lg font-semibold text-gray-900 dark:text-white">
              Edit Profile
            </Dialog.Title>
            <button
              onClick={handleClose}
              disabled={isSubmitting || uploadingAvatar}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 disabled:opacity-50"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          {/* Content */}
          <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
            {/* Avatar Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                Avatar
              </label>
              <div className="flex items-center gap-4">
                {/* Avatar Preview */}
                <div className="w-20 h-20 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt="Avatar preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <PhotoIcon className="h-8 w-8 text-gray-400" />
                  )}
                </div>

                {/* Upload Button */}
                <div className="flex-1">
                  <input
                    type="file"
                    id="avatar-upload"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    disabled={uploadingAvatar || isSubmitting}
                    className="hidden"
                  />
                  <label
                    htmlFor="avatar-upload"
                    className="
                      inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600
                      rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300
                      hover:bg-gray-50 dark:hover:bg-gray-600 cursor-pointer transition-colors
                      disabled:opacity-50 disabled:cursor-not-allowed
                    "
                  >
                    {uploadingAvatar ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-400 border-t-transparent"></div>
                        Uploading...
                      </>
                    ) : (
                      <>
                        <CloudArrowUpIcon className="h-4 w-4" />
                        Change Avatar
                      </>
                    )}
                  </label>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    JPG, PNG up to 5MB
                  </p>
                </div>
              </div>
            </div>

            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Username
              </label>
              <input
                type="text"
                {...register('username')}
                className="
                  w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                  bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                "
                placeholder="Enter your username"
              />
              {errors.username && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.username.message}
                </p>
              )}
            </div>

            {/* Bio */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Bio
              </label>
              <textarea
                {...register('bio')}
                rows={4}
                className="
                  w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                  bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                  resize-none
                "
                placeholder="Tell us about yourself..."
              />
              {errors.bio && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.bio.message}
                </p>
              )}
            </div>

            {/* Website */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Website
              </label>
              <input
                type="url"
                {...register('website')}
                className="
                  w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                  bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                "
                placeholder="https://yourwebsite.com"
              />
              {errors.website && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.website.message}
                </p>
              )}
            </div>

            {/* Social Links */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Twitter
                </label>
                <input
                  type="text"
                  {...register('twitter')}
                  className="
                    w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                    bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                    focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                  "
                  placeholder="@username"
                />
                {errors.twitter && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.twitter.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Discord
                </label>
                <input
                  type="text"
                  {...register('discord')}
                  className="
                    w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                    bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                    focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                  "
                  placeholder="username#1234"
                />
                {errors.discord && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.discord.message}
                  </p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting || uploadingAvatar}
                className="
                  flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600
                  text-gray-700 dark:text-gray-300 font-medium rounded-lg
                  hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors
                  disabled:opacity-50 disabled:cursor-not-allowed
                "
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || uploadingAvatar}
                className="
                  flex-1 px-4 py-2 bg-primary-600 hover:bg-primary-700 
                  disabled:bg-gray-400 text-white font-medium rounded-lg
                  transition-colors flex items-center justify-center gap-2
                "
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>
          </form>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}
