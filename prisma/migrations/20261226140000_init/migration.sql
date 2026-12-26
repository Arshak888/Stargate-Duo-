CREATE TYPE "UserStatus" AS ENUM ('ONLINE','AWAY','BUSY','OFFLINE');
CREATE TYPE "FriendRequestStatus" AS ENUM ('PENDING','ACCEPTED','DECLINED','CANCELED');
CREATE TYPE "RoomVisibility" AS ENUM ('PUBLIC','FRIENDS','PRIVATE');
CREATE TYPE "RoomStatus" AS ENUM ('WAITING','PLAYING','FINISHED','CLOSED');
CREATE TYPE "RoomMemberRole" AS ENUM ('HOST','PLAYER','SPECTATOR');

CREATE TABLE "User" (
  "id" TEXT NOT NULL, "username" VARCHAR(24) NOT NULL, "email" VARCHAR(254) NOT NULL,
  "passwordHash" TEXT NOT NULL, "displayName" VARCHAR(40) NOT NULL, "bio" VARCHAR(240) NOT NULL DEFAULT '',
  "avatarUrl" TEXT, "locale" VARCHAR(2) NOT NULL DEFAULT 'en', "status" "UserStatus" NOT NULL DEFAULT 'OFFLINE',
  "xp" INTEGER NOT NULL DEFAULT 0, "level" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Session" (
  "id" TEXT NOT NULL, "tokenHash" TEXT NOT NULL, "userId" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "FriendRequest" (
  "id" TEXT NOT NULL, "senderId" TEXT NOT NULL, "receiverId" TEXT NOT NULL,
  "status" "FriendRequestStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FriendRequest_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Friendship" (
  "id" TEXT NOT NULL, "userAId" TEXT NOT NULL, "userBId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Friendship_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Game" (
  "id" TEXT NOT NULL, "slug" VARCHAR(48) NOT NULL, "name" VARCHAR(80) NOT NULL,
  "description" VARCHAR(400) NOT NULL DEFAULT '', "minPlayers" INTEGER NOT NULL DEFAULT 2,
  "maxPlayers" INTEGER NOT NULL DEFAULT 8, "isActive" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Game_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "GameRoom" (
  "id" TEXT NOT NULL, "code" VARCHAR(12) NOT NULL, "name" VARCHAR(64) NOT NULL,
  "gameId" TEXT NOT NULL, "hostId" TEXT NOT NULL, "visibility" "RoomVisibility" NOT NULL DEFAULT 'PRIVATE',
  "status" "RoomStatus" NOT NULL DEFAULT 'WAITING', "maxPlayers" INTEGER NOT NULL DEFAULT 8,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  "closedAt" TIMESTAMP(3), CONSTRAINT "GameRoom_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "RoomMember" (
  "id" TEXT NOT NULL, "roomId" TEXT NOT NULL, "userId" TEXT NOT NULL,
  "role" "RoomMemberRole" NOT NULL DEFAULT 'PLAYER', "isReady" BOOLEAN NOT NULL DEFAULT false,
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "leftAt" TIMESTAMP(3),
  CONSTRAINT "RoomMember_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ChatMessage" (
  "id" TEXT NOT NULL, "roomId" TEXT NOT NULL, "senderId" TEXT NOT NULL,
  "body" VARCHAR(2000) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "RoomInvite" (
  "id" TEXT NOT NULL, "codeHash" TEXT NOT NULL, "roomId" TEXT NOT NULL, "creatorId" TEXT NOT NULL,
  "recipientId" TEXT, "expiresAt" TIMESTAMP(3) NOT NULL, "acceptedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RoomInvite_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_status_updatedAt_idx" ON "User"("status","updatedAt");
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");
CREATE INDEX "Session_userId_expiresAt_idx" ON "Session"("userId","expiresAt");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
CREATE UNIQUE INDEX "FriendRequest_senderId_receiverId_key" ON "FriendRequest"("senderId","receiverId");
CREATE INDEX "FriendRequest_receiverId_status_createdAt_idx" ON "FriendRequest"("receiverId","status","createdAt");
CREATE INDEX "FriendRequest_senderId_status_createdAt_idx" ON "FriendRequest"("senderId","status","createdAt");
CREATE UNIQUE INDEX "Friendship_userAId_userBId_key" ON "Friendship"("userAId","userBId");
CREATE INDEX "Friendship_userBId_idx" ON "Friendship"("userBId");
CREATE UNIQUE INDEX "Game_slug_key" ON "Game"("slug");
CREATE UNIQUE INDEX "GameRoom_code_key" ON "GameRoom"("code");
CREATE INDEX "GameRoom_status_visibility_createdAt_idx" ON "GameRoom"("status","visibility","createdAt");
CREATE INDEX "GameRoom_hostId_createdAt_idx" ON "GameRoom"("hostId","createdAt");
CREATE UNIQUE INDEX "RoomMember_roomId_userId_key" ON "RoomMember"("roomId","userId");
CREATE INDEX "RoomMember_userId_leftAt_idx" ON "RoomMember"("userId","leftAt");
CREATE INDEX "ChatMessage_roomId_createdAt_idx" ON "ChatMessage"("roomId","createdAt");
CREATE INDEX "ChatMessage_senderId_createdAt_idx" ON "ChatMessage"("senderId","createdAt");
CREATE UNIQUE INDEX "RoomInvite_codeHash_key" ON "RoomInvite"("codeHash");
CREATE INDEX "RoomInvite_roomId_expiresAt_idx" ON "RoomInvite"("roomId","expiresAt");
CREATE INDEX "RoomInvite_recipientId_acceptedAt_idx" ON "RoomInvite"("recipientId","acceptedAt");

ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FriendRequest" ADD CONSTRAINT "FriendRequest_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FriendRequest" ADD CONSTRAINT "FriendRequest_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_userAId_fkey" FOREIGN KEY ("userAId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_userBId_fkey" FOREIGN KEY ("userBId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GameRoom" ADD CONSTRAINT "GameRoom_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GameRoom" ADD CONSTRAINT "GameRoom_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RoomMember" ADD CONSTRAINT "RoomMember_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "GameRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RoomMember" ADD CONSTRAINT "RoomMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "GameRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RoomInvite" ADD CONSTRAINT "RoomInvite_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "GameRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RoomInvite" ADD CONSTRAINT "RoomInvite_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RoomInvite" ADD CONSTRAINT "RoomInvite_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
