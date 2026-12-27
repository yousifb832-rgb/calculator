"""Analytic 3-joint inverse kinematics for the piano's spider legs."""
import math,numpy as np
from mathutils import Vector as V,Matrix as M
def solve(hip,foot,PL,bend=1):
    """hip, foot in body space -> matrices for coxa, femur, tibia (each modelled along +X)"""
    hip,foot=V(hip),V(foot);d=foot-hip;yaw=math.atan2(d.y,d.x);u=V((math.cos(yaw),math.sin(yaw),0));up=V((0,0,1))
    k=hip+u*PL['cox'];e=foot-k;h=e.dot(u);v=e.z;D=math.hypot(h,v);a,b=PL['fem'],PL['tib'];D=min(max(D,abs(a-b)+.02),(a+b)*.998)
    base=math.atan2(v,h);A=math.acos(max(-1,min(1,(a*a+D*D-b*b)/(2*a*D))));ang=base+A*bend;kn=k+(u*math.cos(ang)+up*math.sin(ang))*a
    en=k+(u*math.cos(base)+up*math.sin(base))*D
    def fr(p,q):
        x=(q-p).normalized();y=up.cross(u).normalized();z=x.cross(y);m=M((x,y,z)).transposed().to_4x4();m.translation=p;return m
    return {'cx':fr(hip,k),'fe':fr(k,kn),'ti':fr(kn,en)}
def rest_foot(PL,i):
    h=PL['hips'][i];s=1 if h[0]>0 else -1;row=i//2;return V((h[0]+s*1.02,h[1]+(.62,0,-.62)[row],0))
def leg_rest(PL,i):return solve(PL['hips'][i],rest_foot(PL,i),PL)
