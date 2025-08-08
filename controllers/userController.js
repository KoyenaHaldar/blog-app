import User from "../models/User.js";

// follow / unfollow
export const follow = async (req, res) => {
  const me = req.user;
  const targetId = req.params.id;
  if (me._id.equals(targetId)) return res.status(400).json({ message: "Cannot follow yourself" });

  const target = await User.findById(targetId);
  if (!target) return res.status(404).json({ message: "User not found" });

  const alreadyFollowing = me.following.includes(target._id);
  if (alreadyFollowing) {
    // unfollow
    me.following = me.following.filter(id => !id.equals(target._id));
    target.followers = target.followers.filter(id => !id.equals(me._id));
    await me.save();
    await target.save();
    return res.json({ message: "Unfollowed" });
  } else {
    me.following.push(target._id);
    target.followers.push(me._id);
    await me.save();
    await target.save();
    return res.json({ message: "Followed" });
  }
};

export const getProfile = async (req, res) => {
  const id = req.params.id || req.user._id;
  const user = await User.findById(id).select("-password").populate("followers following", "name username");
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
};
